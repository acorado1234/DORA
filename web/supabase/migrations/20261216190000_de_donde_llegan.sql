-- =====================================================================
-- De dónde llegan (t05, 16 dic 2026).
--
-- La métrica de la cuenta de TikTok es gente que llega, no vistas. Los
-- enlaces de la bio y de los videos llevan ?de=tiktok; al crear su perfil
-- queda anotado por dónde llegó esa persona, una sola vez.
--
-- Va en su propia tabla y NO en perfiles: perfiles la leen otras personas
-- y esto no lo lee nadie, ni su dueña ni un admin. Solo sale en conteos.
-- Sin origen = sin fila. Solo se agrega en la primera hora del perfil, no
-- se cambia ni se quita, y se borra junto con la cuenta.
--
-- Solo agrega una tabla y una función. No toca datos. Segura en vivo.
-- =====================================================================

create table public.origen_de_perfil (
  perfil_id uuid primary key references public.perfiles (id) on delete cascade,
  llego_de text not null check (llego_de in ('tiktok', 'instagram', 'whatsapp', 'otro'))
);
comment on table public.origen_de_perfil is 'Por qué enlace llegó cada persona (?de=). Se anota una vez, al crear el perfil. Nadie la lee: solo sale en conteos de llegaron_por().';

alter table public.origen_de_perfil enable row level security;

create policy origen_de_perfil_al_crearse on public.origen_de_perfil
  for insert to authenticated
  with check (
    perfil_id = (select auth.uid())
    and exists (select 1 from public.perfiles p where p.id = perfil_id and p.creado > now() - interval '1 hour')
  );

revoke all on public.origen_de_perfil from anon, authenticated;
grant insert (perfil_id, llego_de) on public.origen_de_perfil to authenticated;

create or replace function public.llegaron_por(p_origen text)
  returns table (
    perfiles    integer,  -- crearon su perfil en los últimos 30 días
    se_sumaron  integer,  -- de esas, se sumaron a unas ganas
    llegaron    integer   -- de esas, llegaron a un encuentro (verificadas por el teléfono)
  )
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin ve de dónde llega la gente.'; end if;
  return query
  with nuevas as (
    select p.id from public.perfiles p
    join public.origen_de_perfil o on o.perfil_id = p.id
    where o.llego_de = p_origen and p.creado > now() - interval '30 days'
  )
  select
    count(*)::integer,
    (count(*) filter (where exists (select 1 from public.inscripciones i where i.perfil_id = n.id)))::integer,
    (count(*) filter (where exists (select 1 from public.llegadas l where l.perfil_id = n.id and l.verificada)))::integer
  from nuevas n;
end;
$$;

comment on function public.llegaron_por(text) is 'De quienes crearon su perfil en los últimos 30 días y llegaron por ese enlace: cuántas son, cuántas se sumaron a unas ganas y cuántas llegaron a un encuentro. Solo admins. Nada por persona.';

revoke execute on function public.llegaron_por(text) from public, anon;
grant execute on function public.llegaron_por(text) to authenticated;
