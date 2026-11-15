-- =====================================================================
-- Mínimos según riesgo en la base (15 nov 2026, ítem s12-1, parte 1c).
--
-- Las ganas se arman con el mínimo que pide su riesgo (docs/SEGURIDAD.md,
-- igual a web/src/dominio/minimos.ts):
--   · de una institución o con estudiantes          → 5 (como siempre)
--   · virtual entre adultos                          → 2
--   · en persona, si todos ya coincidieron           → 3
--   · en persona entre desconocidos                  → 5
-- Quien organiza puede pedir más: si guardó un mínimo mayor a 5, manda ese.
-- El mínimo se CALCULA, nunca se guarda: eventos.minimo y su check
-- (minimo >= nace()) quedan igual, así que no hace falta aflojar nada.
-- Lugar público del catálogo y revisión del primer presencial: intactos.
--
-- "Ya coincidieron": cada persona apuntada tiene una llegada verificada a
-- otro encuentro donde también llegó, verificada, otra de las apuntadas.
-- Si alguien suma acompañantes (cupos > 1), no se sabe quiénes son: 5.
--
-- Agrega dos funciones, una columna al final de eventos_resumen y reemplaza
-- (create or replace, mismo cuerpo salvo el mínimo) las funciones que
-- comparaban con eventos.minimo. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.ya_coincidieron(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select count(*) >= 2
     and bool_and(i.cupos = 1)
     and bool_and(exists (
           select 1
           from public.llegadas mia
           join public.llegadas otra on otra.evento_id = mia.evento_id and otra.perfil_id <> mia.perfil_id and otra.verificada
           join public.inscripciones companera on companera.evento_id = p_evento and companera.perfil_id = otra.perfil_id
           where mia.perfil_id = i.perfil_id and mia.verificada and mia.evento_id <> p_evento))
  from public.inscripciones i
  where i.evento_id = p_evento
$$;
comment on function public.ya_coincidieron(uuid) is 'Cada persona apuntada ya llegó (verificada) a un encuentro con otra de las apuntadas. Igual a yaCoincidieron en dominio/minimos.ts.';

create or replace function public.minimo_efectivo(p_evento uuid) returns integer
  language sql stable security definer set search_path = '' as $$
  select case
           when e.minimo > public.nace() then e.minimo
           when c.tipo = 'institucion' or e.publico = 'estudiantes' then public.nace()
           when e.modalidad = 'virtual' then 2
           when public.ya_coincidieron(e.id) then 3
           else public.nace()
         end
  from public.eventos e
  left join public.comunidades c on c.id = e.comunidad_id
  where e.id = p_evento
$$;
comment on function public.minimo_efectivo(uuid) is 'Con cuántas se arman estas ganas según su riesgo (2, 3 o 5; más si quien organiza lo pidió). Igual a minimoDeGanas en dominio/minimos.ts.';

revoke execute on function public.ya_coincidieron(uuid) from public, anon, authenticated;
revoke execute on function public.minimo_efectivo(uuid) from public, anon;
grant execute on function public.minimo_efectivo(uuid) to authenticated;

-- ===== resumen: minimo_efectivo al final (no cambia las de antes) =====
create or replace view public.eventos_resumen with (security_invoker = true) as
  select e.id, e.comunidad_id, e.organizador_id, e.titulo, e.descripcion, e.area, e.modalidad, e.lugar,
         e.publico, e.edad_minima, e.inicia_en, e.duracion_min, e.cierra_en, e.minimo, e.maximo,
         e.cancelado, e.creado,
         public.cupos_ocupados(e.id) as inscritos,
         e.lugar_id, e.revision, e.proposito,
         public.minimo_efectivo(e.id) as minimo_efectivo
  from public.eventos e;

-- ===== resultados: "se armó" con el mínimo efectivo ===================
create or replace view public.resultados_eventos with (security_invoker = true) as
  select e.id as evento_id,
         e.titulo,
         e.inicia_en,
         e.comunidad_id,
         e.minimo,
         public.cupos_ocupados(e.id) >= public.minimo_efectivo(e.id) as se_armo,
         public.cupos_ocupados(e.id) as sumados,
         (select count(*) from public.llegadas l where l.evento_id = e.id)::integer as llegaron,
         (select count(*) from public.llegadas l where l.evento_id = e.id and l.verificada)::integer as llegaron_verificados
  from public.eventos e
  where e.modalidad = 'presencial'
    and not e.cancelado
    and e.revision in ('no_requiere','aprobada')
    and e.inicia_en <= now()
    and (public.es_admin() or e.organizador_id = (select auth.uid()));

-- ===== las que comparaban con eventos.minimo ==========================
create or replace function public.puede_ver_enlace(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.es_organizador(p_evento)
      or exists (
        select 1 from public.eventos e
        join public.inscripciones i on i.evento_id = e.id and i.perfil_id = auth.uid()
        where e.id = p_evento and not e.cancelado and public.cupos_ocupados(e.id) >= public.minimo_efectivo(e.id)
      )
$$;

create or replace function public.validar_inscripcion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  ocupados integer;
begin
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

create or replace function public.avisar_por_inscripcion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  ahora_van integer;
  antes_iban integer;
  minimo integer;
begin
  select * into ev from public.eventos where id = new.evento_id;
  if not found or ev.cancelado then return new; end if;
  ahora_van := public.cupos_ocupados(new.evento_id);
  antes_iban := ahora_van - new.cupos;
  minimo := public.minimo_efectivo(ev.id);

  if ahora_van >= minimo and (
       antes_iban < minimo
       or not exists (select 1 from public.avisos a where a.evento_id = ev.id and a.tipo = 'se_armo')
     ) then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'se_armo', ev.id from public.inscripciones i where i.evento_id = ev.id
      union
      select ev.organizador_id, 'se_armo', ev.id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  elsif antes_iban < minimo - 2 and ahora_van >= minimo - 2 then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'faltan_2', ev.id from public.inscripciones i where i.evento_id = ev.id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  end if;
  return new;
end $$;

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
  if quedan + old.cupos >= public.minimo_efectivo(ev.id) and quedan < public.minimo_efectivo(ev.id) then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'quedaron_pocos', ev.id from public.inscripciones i where i.evento_id = ev.id
      union
      select ev.organizador_id, 'quedaron_pocos', ev.id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  end if;
  return old;
end $$;

create or replace function public.cuaderno_beta()
  returns table (
    con_cuenta       integer,  -- personas con cuenta
    con_perfil       integer,  -- terminaron su perfil
    en_ganas         integer,  -- se sumaron a unas ganas o tiraron las suyas
    en_ganas_armadas integer,  -- estuvieron en unas ganas que llegaron a su mínimo
    llegaron         integer,  -- marcaron "Ya llegué" al menos una vez
    contestaron      integer,  -- contestaron "¿Todo bien?" al menos una vez
    volvieron        integer   -- llegaron a 2 o más encuentros
  )
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin ve el cuaderno de la beta.'; end if;
  return query
  with en_ganas as (
    select i.perfil_id, i.evento_id from public.inscripciones i
    union
    select e.organizador_id, e.id from public.eventos e
  ),
  armadas as (
    select e.id from public.eventos e
    where not e.cancelado and public.cupos_ocupados(e.id) >= public.minimo_efectivo(e.id)
  )
  select
    (select count(*) from auth.users)::integer,
    (select count(*) from public.perfiles)::integer,
    (select count(distinct g.perfil_id) from en_ganas g)::integer,
    (select count(distinct g.perfil_id) from en_ganas g join armadas a on a.id = g.evento_id)::integer,
    (select count(distinct l.perfil_id) from public.llegadas l)::integer,
    (select count(distinct t.perfil_id) from public.todo_bien t)::integer,
    (select count(*) from (select l.perfil_id from public.llegadas l group by l.perfil_id having count(*) >= 2) v)::integer;
end;
$$;

-- ===== las vistas públicas muestran el mismo número =================
create or replace function public.vista_publica_ganas(p_evento uuid, p_codigo text default null)
returns table (titulo text, dia date, zona text, modalidad text, comunidad text, area text, minimo integer, van integer, invita text)
  language sql stable security definer set search_path = '' as $$
  select e.titulo,
         (e.inicia_en at time zone 'America/Guatemala')::date,
         l.zona,
         e.modalidad,
         c.nombre,
         c.area,
         public.minimo_efectivo(e.id),
         public.cupos_ocupados(e.id),
         (select public.nombre_con_inicial(p.nombre)
            from public.invitaciones i
            join public.inscripciones x on x.evento_id = i.evento_id and x.perfil_id = i.perfil_id
            join public.perfiles p on p.id = i.perfil_id
           where i.codigo = p_codigo and i.evento_id = e.id)
  from public.eventos e
  left join public.lugares l on l.id = e.lugar_id
  left join public.comunidades c on c.id = e.comunidad_id
  where e.id = p_evento
    and not e.cancelado
    and e.revision in ('no_requiere','aprobada')
    and e.publico <> 'estudiantes'
    and e.inicia_en > now()
$$;

create or replace function public.ganas_publicas_de_comunidad(p_slug text)
returns table (id uuid, titulo text, dia date, zona text, modalidad text, minimo integer, van integer)
  language sql stable security definer set search_path = '' as $$
  select e.id, e.titulo, (e.inicia_en at time zone 'America/Guatemala')::date, l.zona, e.modalidad, public.minimo_efectivo(e.id),
         public.cupos_ocupados(e.id)
  from public.eventos e
  join public.comunidades_resumen c on c.id = e.comunidad_id
  left join public.lugares l on l.id = e.lugar_id
  where c.slug = p_slug and c.tipo = 'abierta' and c.nacio
    and not e.cancelado
    and e.revision in ('no_requiere','aprobada')
    and e.publico <> 'estudiantes'
    and e.inicia_en > now()
  order by e.inicia_en
  limit 3
$$;
