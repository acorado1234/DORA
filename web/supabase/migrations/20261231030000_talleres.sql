-- =====================================================================
-- "Ganas del taller" (1/2) · s69-1, 25 dic 2026.
--
-- Para el primer taller con colegios (enero 2027): Adrián arma un taller
-- ligado a unas ganas aprobadas y comparte su enlace /taller/CODIGO con
-- las personas adultas que asisten. Quien entra por ahí queda anotada como
-- 'taller' (con su taller) en origen_de_perfil, y el Cuaderno cuenta por
-- taller cuántas crean perfil, se suman y llegan. El colegio nunca ve
-- quién fue: solo hay conteos, y solo para un admin.
--
-- El enlace no cambia mínimos, permisos, edad ni la revisión del primer
-- presencial: solo dice de dónde llegó alguien.
--
-- Solo agrega: una tabla, una columna nullable, checks nuevos y funciones.
-- El check viejo de llego_de se cambia por uno más amplio, como en
-- 20261230030000. No toca datos. Segura en vivo.
-- =====================================================================

create table public.talleres (
  id          uuid primary key default gen_random_uuid(),
  codigo      text not null unique check (codigo ~ '^[A-Z0-9]{6,8}$'),
  nombre      text not null check (char_length(btrim(nombre)) between 3 and 60),
  evento_id   uuid not null references public.eventos (id) on delete cascade,
  activo      boolean not null default true,
  creado_por  uuid not null default auth.uid() references public.perfiles (id),
  creado      timestamptz not null default now()
);
comment on table public.talleres is 'Talleres con colegios: un código para el enlace /taller/CODIGO y las ganas a las que lleva. Solo admins la leen y la cambian; la página pública usa taller_por_codigo().';

alter table public.talleres enable row level security;

create policy talleres_solo_admin on public.talleres
  for all to authenticated
  using (public.es_admin())
  with check (public.es_admin());

revoke all on public.talleres from anon, authenticated;
grant select on public.talleres to authenticated;
grant insert (codigo, nombre, evento_id) on public.talleres to authenticated;
grant update (nombre, activo) on public.talleres to authenticated;

-- Lo único que sale para la página pública: nombre y ganas, si el taller
-- está activo y sus ganas siguen abiertas para adultos.
create or replace function public.taller_por_codigo(p_codigo text)
  returns table (nombre text, evento_id uuid)
  language sql stable security definer set search_path = '' as $$
  select t.nombre, t.evento_id
  from public.talleres t
  join public.eventos e on e.id = t.evento_id
  where t.codigo = upper(btrim(p_codigo))
    and t.activo
    and not e.cancelado
    and e.revision in ('no_requiere', 'aprobada')
    and e.publico <> 'estudiantes'
    and e.inicia_en > now();
$$;
comment on function public.taller_por_codigo(text) is 'Nombre y ganas de un taller activo, si sus ganas están aprobadas, abiertas a adultos y por venir. Si no, nada.';

revoke execute on function public.taller_por_codigo(text) from public;
grant execute on function public.taller_por_codigo(text) to anon, authenticated;

-- Para el check de origen_de_perfil: quien se anota no puede leer talleres.
create or replace function public.taller_activo(p_taller uuid)
  returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.talleres t where t.id = p_taller and t.activo);
$$;
revoke execute on function public.taller_activo(uuid) from public, anon;
grant execute on function public.taller_activo(uuid) to authenticated;

-- Origen 'taller', con su taller.
alter table public.origen_de_perfil
  add column taller_id uuid references public.talleres (id) on delete set null;

alter table public.origen_de_perfil
  add constraint origen_de_perfil_llego_de_con_taller
  check (llego_de in ('tiktok', 'instagram', 'whatsapp', 'otro', 'recien_llegue', 'taller')) not valid;

alter table public.origen_de_perfil drop constraint if exists origen_de_perfil_llego_de_lista;

-- El taller_id va solo con 'taller' (y 'taller' sin taller_id queda si el
-- taller se borra: on delete set null).
alter table public.origen_de_perfil
  add constraint origen_de_perfil_taller_solo_con_taller
  check (taller_id is null or llego_de = 'taller') not valid;

-- Al anotarse: además de lo propio y la primera hora (la política de
-- siempre), un taller_id tiene que ser de un taller activo.
create policy origen_de_perfil_taller_activo on public.origen_de_perfil
  as restrictive for insert to authenticated
  with check (
    (llego_de = 'taller') = (taller_id is not null)
    and (taller_id is null or public.taller_activo(taller_id))
  );

grant insert (taller_id) on public.origen_de_perfil to authenticated;

create or replace function public.llegaron_por_taller()
  returns table (
    taller_id   uuid,
    nombre      text,
    perfiles    integer,  -- crearon su perfil por el enlace del taller
    se_sumaron  integer,  -- de esas, se sumaron a unas ganas
    llegaron    integer   -- de esas, llegaron a un encuentro (verificadas por el teléfono)
  )
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin ve de dónde llega la gente.'; end if;
  return query
  select
    t.id,
    t.nombre,
    count(o.perfil_id)::integer,
    (count(o.perfil_id) filter (where exists (select 1 from public.inscripciones i where i.perfil_id = o.perfil_id)))::integer,
    (count(o.perfil_id) filter (where exists (select 1 from public.llegadas l where l.perfil_id = o.perfil_id and l.verificada)))::integer
  from public.talleres t
  left join public.origen_de_perfil o on o.taller_id = t.id and o.llego_de = 'taller'
  group by t.id, t.nombre, t.creado
  order by t.creado desc;
end;
$$;
comment on function public.llegaron_por_taller() is 'Por taller: cuántas crearon su perfil por su enlace, cuántas se sumaron a unas ganas y cuántas llegaron. Solo admins. Nada por persona (la pantalla dice "pocas" de 1 a 2).';

revoke execute on function public.llegaron_por_taller() from public, anon;
grant execute on function public.llegaron_por_taller() to authenticated;
