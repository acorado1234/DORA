-- =====================================================================
-- Eventos: las 3 reglas de fuego, puestas en la base (docs/SEGURIDAD.md).
--
--   1. Todo arranca con 5: ningún evento se crea con un mínimo menor a
--      public.nace(). Un presencial cierra su inscripción al menos 48 h
--      antes; si a esa hora no llegó al mínimo, queda "apagado" solo.
--   2. Presencial = lugar aliado: un presencial solo se crea en un lugar
--      del catálogo de DORA (activo). Nada de direcciones sueltas.
--   3. El primer presencial se revisa: el primero de cada organizador
--      pide contar por qué y para quién es, y nadie más lo ve ni se
--      inscribe hasta que un admin lo apruebe.
--
-- Solo AGREGA reglas: no borra columnas ni datos. Las restricciones van
-- con NOT VALID, así que aplican a todo lo nuevo sin frenar la migración
-- por eventos viejos. Segura de correr en vivo.
-- =====================================================================

-- ===== catálogo de lugares aliados ====================================
create table public.lugares_aliados (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null check (char_length(nombre) between 3 and 120),
  tipo          text not null check (tipo in ('institucion','biblioteca','coworking','cafe','municipal','otro')),
  direccion     text not null check (char_length(direccion) between 5 and 200),
  zona          text check (zona is null or char_length(zona) <= 80),
  comunidad_id  uuid references public.comunidades (id) on delete set null,
  activo        boolean not null default true,
  creado        timestamptz not null default now()
);
comment on table public.lugares_aliados is 'Lugares con gente y encargado donde se puede hacer un evento presencial. Solo un admin los agrega o desactiva.';

alter table public.lugares_aliados enable row level security;
revoke all on public.lugares_aliados from anon, authenticated;
grant select on public.lugares_aliados to authenticated;
grant insert (nombre, tipo, direccion, zona, comunidad_id, activo),
      update (nombre, tipo, direccion, zona, comunidad_id, activo)
  on public.lugares_aliados to authenticated;

create policy lugares_ver    on public.lugares_aliados for select to authenticated using (activo or public.es_admin());
create policy lugares_crear  on public.lugares_aliados for insert to authenticated with check (public.es_admin());
create policy lugares_editar on public.lugares_aliados for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- ===== eventos: lugar, revisión y propósito ===========================
alter table public.eventos
  add column lugar_id  uuid references public.lugares_aliados (id),
  add column revision  text not null default 'no_requiere'
    check (revision in ('no_requiere','pendiente','aprobada','rechazada')),
  add column proposito text check (proposito is null or char_length(proposito) <= 500);

comment on column public.eventos.lugar    is 'Detalle dentro del lugar aliado (ej. "Salón 3"). El lugar en sí va en lugar_id.';
comment on column public.eventos.revision is 'La pone la base: pendiente si es el primer presencial de quien organiza. Solo un admin la cambia.';

create index eventos_lugar_idx on public.eventos (lugar_id);
create index eventos_pendientes_idx on public.eventos (creado) where revision = 'pendiente';

alter table public.eventos
  add constraint eventos_minimo_nace check (minimo >= public.nace()) not valid,
  add constraint eventos_presencial_en_lugar_aliado check (modalidad <> 'presencial' or lugar_id is not null) not valid,
  add constraint eventos_presencial_cierra_48h check (modalidad <> 'presencial' or cierra_en <= inicia_en - interval '48 hours') not valid;

-- Quien organiza ya puede elegir el lugar; la revisión nunca la toca.
grant insert (lugar_id, proposito), update (lugar_id) on public.eventos to authenticated;

-- ===== disparador: lugar aliado y revisión del primer presencial =====
create or replace function public.revisar_evento() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.modalidad = 'presencial' and not exists (
    select 1 from public.lugares_aliados where id = new.lugar_id and activo
  ) then
    raise exception 'Un evento presencial solo se hace en un lugar aliado de DORA.';
  end if;

  if tg_op = 'INSERT' then
    new.revision := 'no_requiere';
    if new.modalidad = 'presencial' and not exists (
      select 1 from public.eventos
      where organizador_id = new.organizador_id and modalidad = 'presencial' and revision = 'aprobada'
    ) then
      if new.proposito is null or char_length(btrim(new.proposito)) < 20 then
        raise exception 'Tu primer presencial lo revisa una persona de DORA: contanos por qué y para quién es.';
      end if;
      new.revision := 'pendiente';
    end if;
  end if;
  return new;
end $$;

revoke execute on function public.revisar_evento() from public, anon, authenticated;

create trigger eventos_revisar
  before insert or update of lugar_id on public.eventos
  for each row execute function public.revisar_evento();

-- ===== quién ve un evento =============================================
-- Uno que espera revisión (o fue rechazado) solo lo ven quien organiza y un admin.
drop policy eventos_ver on public.eventos;
create policy eventos_ver on public.eventos for select to authenticated using (
  revision in ('no_requiere','aprobada')
  or organizador_id = (select auth.uid())
  or public.es_admin()
);

-- ===== inscripciones: solo a eventos publicados =======================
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
  if now() > ev.cierra_en then raise exception 'La inscripción ya cerró.'; end if;
  select coalesce(sum(cupos), 0) into ocupados from public.inscripciones
    where evento_id = new.evento_id and perfil_id <> new.perfil_id;
  if ev.maximo is not null and ocupados + new.cupos > ev.maximo then
    raise exception 'Ya no hay cupos suficientes.';
  end if;
  return new;
end $$;

-- ===== acciones de admin: aprobar o rechazar un primer presencial =====
create or replace function public.aprobar_evento(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa eventos.'; end if;
  update public.eventos set revision = 'aprobada' where id = p_evento and revision = 'pendiente';
  if not found then raise exception 'Ese evento no está esperando revisión.'; end if;
end $$;

create or replace function public.rechazar_evento(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa eventos.'; end if;
  update public.eventos set revision = 'rechazada' where id = p_evento and revision = 'pendiente';
  if not found then raise exception 'Ese evento no está esperando revisión.'; end if;
end $$;

revoke execute on function public.aprobar_evento(uuid), public.rechazar_evento(uuid) from public, anon;
grant execute on function public.aprobar_evento(uuid), public.rechazar_evento(uuid) to authenticated;

-- ===== resumen: las columnas nuevas, al final (no cambia las de antes) =
create or replace view public.eventos_resumen with (security_invoker = true) as
  select e.id, e.comunidad_id, e.organizador_id, e.titulo, e.descripcion, e.area, e.modalidad, e.lugar,
         e.publico, e.edad_minima, e.inicia_en, e.duracion_min, e.cierra_en, e.minimo, e.maximo,
         e.cancelado, e.creado,
         public.cupos_ocupados(e.id) as inscritos,
         e.lugar_id, e.revision, e.proposito
  from public.eventos e;
