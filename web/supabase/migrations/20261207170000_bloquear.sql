-- =====================================================================
-- Bloquear a una persona (7 dic 2026, ítem s46-1; lo exige Apple 1.2).
--
--   · Tabla bloqueos: quien bloquea y a quién. Solo quien bloquea lee,
--     crea y quita sus filas. La persona bloqueada nunca se entera.
--   · hay_bloqueo(a, b): ¿hay un bloqueo entre las dos, en cualquier
--     dirección? Sin decir quién bloqueó a quién, y solo si una de las
--     dos es quien pregunta.
--   · con_bloqueo(personas): de una lista, las que tienen un bloqueo con
--     quien pregunta (para que datos/ filtre Cerca, Para vos y el feed).
--   · Regla de fuego: bloquear NUNCA saca a nadie de unas ganas ni lo
--     esconde de "Quiénes van" de un presencial. Aquí no se toca nada de
--     inscripciones: el filtro vive solo en datos/ y nunca en esa lista.
--
-- Solo agrega una tabla y dos funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.bloqueos (
  quien_bloquea uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  bloqueada     uuid not null references public.perfiles (id) on delete cascade,
  creado_en     timestamptz not null default now(),
  primary key (quien_bloquea, bloqueada),
  constraint bloqueos_no_a_una_misma check (quien_bloquea <> bloqueada)
);
comment on table public.bloqueos is 'Personas que alguien bloqueó. Solo las ve quien bloquea; la bloqueada nunca se entera.';
create index bloqueos_bloqueada_idx on public.bloqueos (bloqueada);

alter table public.bloqueos enable row level security;
revoke all on public.bloqueos from anon, authenticated;
grant select (quien_bloquea, bloqueada, creado_en) on public.bloqueos to authenticated;
grant insert (bloqueada) on public.bloqueos to authenticated;
grant delete on public.bloqueos to authenticated;

create policy bloqueos_ver on public.bloqueos for select to authenticated
  using (quien_bloquea = (select auth.uid()));
create policy bloqueos_crear on public.bloqueos for insert to authenticated
  with check (quien_bloquea = (select auth.uid()));
create policy bloqueos_quitar on public.bloqueos for delete to authenticated
  using (quien_bloquea = (select auth.uid()));

-- ¿Hay un bloqueo entre a y b? Solo responde si quien pregunta es una de las dos.
create or replace function public.hay_bloqueo(p_a uuid, p_b uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) in (p_a, p_b) and exists (
    select 1 from public.bloqueos
    where (quien_bloquea = p_a and bloqueada = p_b)
       or (quien_bloquea = p_b and bloqueada = p_a)
  );
$$;

revoke execute on function public.hay_bloqueo(uuid, uuid) from public, anon;
grant execute on function public.hay_bloqueo(uuid, uuid) to authenticated;

-- De una lista de personas, las que tienen un bloqueo (en cualquier dirección) con quien pregunta.
create or replace function public.con_bloqueo(p_personas uuid[]) returns setof uuid
  language sql stable security definer set search_path = '' as $$
  select distinct persona from unnest(p_personas) as persona
  where public.hay_bloqueo((select auth.uid()), persona);
$$;

revoke execute on function public.con_bloqueo(uuid[]) from public, anon;
grant execute on function public.con_bloqueo(uuid[]) to authenticated;
