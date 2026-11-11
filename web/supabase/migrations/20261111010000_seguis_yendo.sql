-- =====================================================================
-- "¿Seguís yendo?" (11 nov 2026, ítem s7-3, parte 1 de 2: base y regla).
--
-- DORA cuida el encuentro, no solo lo arma:
--   · seguis_yendo   → el día antes (entre 18 y 30 h antes), a cada persona
--                      apuntada a un presencial, una sola vez. Lo crea
--                      pedir_confirmaciones(), que corre el despertador y la app
--                      al abrir Mi semana. Es idempotente.
--   · quedaron_pocos → si alguien cancela a menos de 24 h y quedan menos del
--                      mínimo, a quienes siguen apuntados (y a quien organiza),
--                      una vez. El texto siempre ofrece un camino.
-- inscripciones.confirmado_en: solo la propia persona lo pone, con
-- confirmar_asistencia(evento). Quien no contesta NO se saca.
-- Quién confirmó solo lo ven la propia persona y quien organiza
-- (confirmaciones_de), nunca el resto de inscritos.
--
-- Solo agrega una columna, dos tipos de aviso, funciones y un disparador.
-- No toca datos. Segura en vivo.
-- =====================================================================

alter table public.inscripciones add column confirmado_en timestamptz;
comment on column public.inscripciones.confirmado_en is 'Cuándo la persona dijo "Sí, voy" el día antes. Solo la pone ella con confirmar_asistencia().';

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien','otra_vez','primer_recuerdo','seguis_yendo','quedaron_pocos'));

-- ===== Pedir confirmación el día antes =================================
create or replace function public.pedir_confirmaciones() returns integer
  language plpgsql security definer set search_path = '' as $$
declare
  creados integer;
begin
  insert into public.avisos (perfil_id, tipo, evento_id)
    select i.perfil_id, 'seguis_yendo', e.id
      from public.eventos e
      join public.inscripciones i on i.evento_id = e.id
     where e.modalidad = 'presencial'
       and not e.cancelado
       and e.revision in ('no_requiere', 'aprobada')
       and e.inicia_en between now() + interval '18 hours' and now() + interval '30 hours'
    on conflict (perfil_id, evento_id, tipo) do nothing;
  get diagnostics creados = row_count;
  return creados;
end $$;

revoke execute on function public.pedir_confirmaciones() from public, anon;
grant execute on function public.pedir_confirmaciones() to authenticated;

-- ===== "Sí, voy": cada quien confirma solo la suya =====================
create or replace function public.confirmar_asistencia(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  update public.inscripciones
     set confirmado_en = coalesce(confirmado_en, now())
   where evento_id = p_evento and perfil_id = (select auth.uid());
  if not found then raise exception 'No estás apuntada o apuntado a estas ganas.'; end if;
  update public.avisos set leido_en = coalesce(leido_en, now())
   where evento_id = p_evento and perfil_id = (select auth.uid()) and tipo = 'seguis_yendo';
end $$;

revoke execute on function public.confirmar_asistencia(uuid) from public, anon;
grant execute on function public.confirmar_asistencia(uuid) to authenticated;

-- ===== Quién confirmó: la propia persona y quien organiza ==============
create or replace function public.confirmaciones_de(p_evento uuid)
  returns table (perfil_id uuid, confirmado_en timestamptz)
  language sql stable security definer set search_path = '' as $$
  select i.perfil_id, i.confirmado_en
    from public.inscripciones i
    join public.eventos e on e.id = i.evento_id
   where i.evento_id = p_evento
     and (i.perfil_id = (select auth.uid()) or e.organizador_id = (select auth.uid()))
$$;

revoke execute on function public.confirmaciones_de(uuid) from public, anon;
grant execute on function public.confirmaciones_de(uuid) to authenticated;

-- ===== "Quedaron pocos": al cancelar a menos de 24 h ===================
create or replace function public.avisar_quedaron_pocos() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  quedan integer;
begin
  select * into ev from public.eventos where id = old.evento_id;
  if not found or ev.cancelado or ev.modalidad <> 'presencial' then return old; end if;
  if ev.inicia_en <= now() or ev.inicia_en > now() + interval '24 hours' then return old; end if;
  quedan := public.cupos_ocupados(ev.id);
  if quedan + old.cupos >= ev.minimo and quedan < ev.minimo then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'quedaron_pocos', ev.id from public.inscripciones i where i.evento_id = ev.id
      union
      select ev.organizador_id, 'quedaron_pocos', ev.id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  end if;
  return old;
end $$;

revoke execute on function public.avisar_quedaron_pocos() from public, anon, authenticated;

create trigger inscripciones_quedaron_pocos
  after delete on public.inscripciones
  for each row execute function public.avisar_quedaron_pocos();
