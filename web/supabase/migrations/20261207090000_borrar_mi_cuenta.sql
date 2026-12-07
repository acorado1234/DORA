-- =====================================================================
-- s45-1 · BORRAR MI CUENTA (lo exigen Apple 5.1.1 y Google Play).
-- Solo agrega una función. No toca datos al correrse: lo que borra pasa
-- dentro de la función, cuando una persona la usa sobre su propia cuenta.
--
-- Qué hace, en orden (siempre sobre auth.uid(), nunca recibe un id):
--   1) sus ganas que vienen se cancelan (las demás personas ven "se canceló");
--   2) sus inscripciones a encuentros que vienen se sueltan, como "Ya no voy";
--   3) lo pasado (ganas que organizó, inscripciones y llegadas) pasa a una
--      "sombra" sin nombre ni foto ("Alguien"), para que "Fuimos 6" y los
--      números de las comunidades no cambien;
--   4) borra su fila de auth.users: con ella se van su perfil, fotos de
--      perfil, publicaciones, recuerdos, membresías y todo lo demás suyo.
-- Fotos en Storage y comunidades que quedan sin organizador: s45-2.
--
-- También: validar_inscripcion() deja pasar el cambio de perfil_id (mismo
-- evento, mismos cupos): no es una inscripción nueva, es lo pasado que se queda.
-- =====================================================================

create or replace function public.validar_inscripcion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  ocupados integer;
begin
  -- Mover una inscripción pasada a la sombra de una cuenta borrada no es inscribirse.
  if tg_op = 'UPDATE' and new.evento_id = old.evento_id and new.cupos = old.cupos then
    return new;
  end if;

  select * into ev from public.eventos where id = new.evento_id for update;
  if not found then raise exception 'El evento no existe.'; end if;
  if ev.revision not in ('no_requiere','aprobada') then raise exception 'Este evento todavía no está publicado.'; end if;
  if ev.cancelado then raise exception 'El evento fue cancelado.'; end if;

  select coalesce(sum(cupos), 0) into ocupados from public.inscripciones
    where evento_id = new.evento_id and perfil_id <> new.perfil_id;

  if now() > ev.cierra_en then
    if public.cupos_ocupados(ev.id) < public.minimo_efectivo(ev.id) then
      raise exception 'La inscripción ya cerró: el evento no llegó a su mínimo.';
    end if;
    if now() > public.ultima_inscripcion(ev.modalidad, ev.inicia_en) then
      raise exception 'La inscripción ya cerró.';
    end if;
  end if;

  if ev.maximo is not null and ocupados + new.cupos > ev.maximo then
    raise exception 'Ya no hay cupos suficientes.';
  end if;
  return new;
end $$;

create or replace function public.borrar_mi_cuenta() returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  sombra uuid;
  p public.perfiles;
  canceladas integer := 0;
  soltadas integer := 0;
  guardadas integer := 0;
begin
  if yo is null then
    raise exception 'Necesitás entrar para borrar tu cuenta.';
  end if;

  update public.eventos set cancelado = true
   where organizador_id = yo and not cancelado and inicia_en > now();
  get diagnostics canceladas = row_count;

  delete from public.inscripciones i using public.eventos e
   where i.evento_id = e.id and i.perfil_id = yo and e.inicia_en > now();
  get diagnostics soltadas = row_count;

  select * into p from public.perfiles where id = yo;
  if p.id is not null and (
       exists (select 1 from public.eventos where organizador_id = yo)
    or exists (select 1 from public.inscripciones where perfil_id = yo)
    or exists (select 1 from public.llegadas where perfil_id = yo)) then
    sombra := gen_random_uuid();
    insert into auth.users (id) values (sombra);
    insert into public.perfiles (id, nombre, rol, intereses, confirmo_mayoria_en)
      values (sombra, 'Alguien', 'Otro', p.intereses, p.confirmo_mayoria_en);
    update public.eventos set organizador_id = sombra where organizador_id = yo;
    update public.inscripciones set perfil_id = sombra where perfil_id = yo;
    get diagnostics guardadas = row_count;
    update public.llegadas set perfil_id = sombra where perfil_id = yo;
  end if;

  delete from auth.users where id = yo;

  return jsonb_build_object('canceladas', canceladas, 'soltadas', soltadas, 'guardadas', guardadas);
end $$;

comment on function public.borrar_mi_cuenta() is
  'Borra la cuenta de quien la llama (auth.uid()). Cancela sus ganas que vienen, suelta sus inscripciones que vienen y deja lo pasado contado a nombre de una sombra "Alguien". No se puede deshacer.';

revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
