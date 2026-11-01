-- =====================================================================
-- "Otra vez" (1 nov 2026, ítem v20261029a "Probemos otro día").
--
-- Cuando quien organiza vuelve a tirar unas ganas suyas (porque no se
-- armaron, "Probemos otro día", o porque quieren repetir), las nuevas
-- recuerdan de cuáles vienen (viene_de) y a quienes dijeron "Yo también"
-- en las anteriores les llega un aviso dentro de la app: "Otra vez: …".
--   · viene_de solo vale si las anteriores son de la misma persona; si no,
--     la base lo deja vacío.
--   · El aviso sale cuando las nuevas se publican (al crearlas o al
--     aprobarse, si esperaban revisión). Nunca a quien organiza.
--
-- Solo agrega una columna, un tipo de aviso, dos funciones y dos
-- disparadores. No toca datos. Segura en vivo.
-- =====================================================================

alter table public.eventos add column viene_de uuid references public.eventos (id) on delete set null;
comment on column public.eventos.viene_de is 'Las ganas anteriores (de la misma persona) de las que vienen estas: "Probemos otro día" o "Repetimos".';
grant insert (viene_de) on public.eventos to authenticated;

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien','otra_vez'));

-- viene_de solo apunta a ganas de la misma persona.
create or replace function public.revisar_viene_de() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.viene_de is not null and not exists (
    select 1 from public.eventos e where e.id = new.viene_de and e.organizador_id = new.organizador_id
  ) then
    new.viene_de := null;
  end if;
  return new;
end $$;

-- A quienes dijeron "Yo también" en las anteriores, menos quien organiza.
create or replace function public.avisar_otra_vez() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.viene_de is not null and new.revision in ('no_requiere','aprobada') and not new.cancelado then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'otra_vez', new.id from public.inscripciones i
      where i.evento_id = new.viene_de and i.perfil_id <> new.organizador_id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  end if;
  return new;
end $$;

revoke execute on function public.revisar_viene_de(), public.avisar_otra_vez() from public, anon, authenticated;

create trigger eventos_revisar_viene_de
  before insert on public.eventos
  for each row execute function public.revisar_viene_de();

create trigger eventos_avisar_otra_vez
  after insert or update of revision on public.eventos
  for each row execute function public.avisar_otra_vez();
