-- =====================================================================
-- "Todo en tu calendario" (8 dic 2026, ítem s39-1).
--
--   · Tabla claves_calendario: una clave secreta por perfil (64 letras
--     al azar). Con ella el teléfono se suscribe a /calendario/<clave>.ics
--     sin sesión. Solo la propia persona lee su clave.
--   · mi_clave_calendario(): devuelve tu clave (la crea la primera vez).
--   · cambiar_clave_calendario(): te da una nueva; la vieja deja de servir.
--   · encuentros_de_calendario(clave): los encuentros ARMADOS donde esa
--     persona va u organiza, de ayer a 60 días (los cancelados también,
--     para que el teléfono los tache). Solo título, hora, modalidad,
--     costo y el lugar del catálogo: NUNCA seña, punto de encuentro ni
--     quiénes van. Clave inválida o vieja = nada, sin decir por qué.
--   · clave_calendario_existe(clave): para que la ruta responda 404 a una
--     clave inventada y un calendario vacío a una real sin encuentros.
--   · Solo perfiles (todos 18+): sin perfil no hay clave.
--
-- Solo agrega una tabla y cinco funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.claves_calendario (
  perfil_id  uuid primary key references public.perfiles (id) on delete cascade,
  clave      text not null unique check (clave ~ '^[0-9a-f]{64}$'),
  creada_en  timestamptz not null default now()
);
comment on table public.claves_calendario is 'Clave secreta de cada persona para suscribir su calendario a DORA. Solo la ve su dueña.';

alter table public.claves_calendario enable row level security;
revoke all on public.claves_calendario from anon, authenticated;
grant select (perfil_id, clave, creada_en) on public.claves_calendario to authenticated;

create policy claves_calendario_ver on public.claves_calendario for select to authenticated
  using (perfil_id = (select auth.uid()));

-- 64 letras hexadecimales al azar (dos uuid v4 sin guiones).
create or replace function public.clave_calendario_nueva() returns text
  language sql volatile set search_path = '' as $$
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
$$;
revoke execute on function public.clave_calendario_nueva() from public, anon, authenticated;

create or replace function public.mi_clave_calendario() returns text
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  la_clave text;
begin
  if yo is null or not exists (select 1 from public.perfiles where id = yo) then
    raise exception 'Necesitás un perfil para tener tu calendario.';
  end if;
  insert into public.claves_calendario (perfil_id, clave)
    values (yo, public.clave_calendario_nueva())
    on conflict (perfil_id) do nothing;
  select clave into la_clave from public.claves_calendario where perfil_id = yo;
  return la_clave;
end $$;
revoke execute on function public.mi_clave_calendario() from public, anon;
grant execute on function public.mi_clave_calendario() to authenticated;

create or replace function public.cambiar_clave_calendario() returns text
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  la_clave text := public.clave_calendario_nueva();
begin
  if yo is null or not exists (select 1 from public.perfiles where id = yo) then
    raise exception 'Necesitás un perfil para tener tu calendario.';
  end if;
  insert into public.claves_calendario (perfil_id, clave) values (yo, la_clave)
    on conflict (perfil_id) do update set clave = excluded.clave, creada_en = now();
  return la_clave;
end $$;
revoke execute on function public.cambiar_clave_calendario() from public, anon;
grant execute on function public.cambiar_clave_calendario() to authenticated;

create or replace function public.encuentros_de_calendario(p_clave text)
  returns table (
    id uuid, titulo text, modalidad text, inicia_en timestamptz, duracion_min integer,
    minimo integer, costo text, cancelado boolean, lugar_nombre text, lugar_direccion text
  )
  language sql stable security definer set search_path = '' as $$
  with duena as (
    select perfil_id from public.claves_calendario
     where p_clave ~ '^[0-9a-f]{64}$' and clave = p_clave
  )
  select e.id, e.titulo, e.modalidad, e.inicia_en, e.duracion_min,
         public.minimo_efectivo(e.id), e.costo, e.cancelado, l.nombre, l.direccion
    from public.eventos e
    join duena d on e.organizador_id = d.perfil_id
                 or exists (select 1 from public.inscripciones i where i.evento_id = e.id and i.perfil_id = d.perfil_id)
    left join public.lugares l on l.id = e.lugar_id
   where e.revision in ('no_requiere', 'aprobada')
     and e.inicia_en >= now() - interval '1 day'
     and e.inicia_en < now() + interval '60 days'
     and public.cupos_ocupados(e.id) >= public.minimo_efectivo(e.id)
   order by e.inicia_en;
$$;
revoke execute on function public.encuentros_de_calendario(text) from public;
grant execute on function public.encuentros_de_calendario(text) to anon, authenticated;

create or replace function public.clave_calendario_existe(p_clave text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.claves_calendario where p_clave ~ '^[0-9a-f]{64}$' and clave = p_clave);
$$;
revoke execute on function public.clave_calendario_existe(text) from public;
grant execute on function public.clave_calendario_existe(text) to anon, authenticated;
