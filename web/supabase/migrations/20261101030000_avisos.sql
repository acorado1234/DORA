-- =====================================================================
-- Avisos dentro de la app (31 oct 2026, ítem s2-5 de la ruta a la beta).
--
-- La base avisa sola, sin que nadie escriba avisos a mano:
--   · faltan_2  → a quienes dijeron "Yo también" cuando a unas ganas les faltan 2.
--   · se_armo   → a quienes van (y a quien organiza) cuando llegan al mínimo.
--   · aprobada / rechazada → a quien organiza, cuando una persona de DORA revisa sus ganas.
-- Cada persona recibe cada tipo una sola vez por ganas.
--
-- RLS: cada quien ve y marca como leídos solo los suyos. Nadie los crea
-- desde la app: los crean disparadores security definer.
--
-- Solo agrega una tabla y dos disparadores. No toca datos. Segura en vivo.
-- =====================================================================

create table public.avisos (
  id        uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  tipo      text not null check (tipo in ('faltan_2','se_armo','aprobada','rechazada')),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  creado    timestamptz not null default now(),
  leido_en  timestamptz,
  unique (perfil_id, evento_id, tipo)
);
create index avisos_sin_leer_idx on public.avisos (perfil_id, creado desc) where leido_en is null;

comment on table public.avisos is 'Avisos dentro de la app (faltan 2, se armó, aprobada, rechazada). Los crea la base; cada quien ve y marca los suyos.';

alter table public.avisos enable row level security;
revoke all on public.avisos from anon, authenticated;
grant select (id, perfil_id, tipo, evento_id, creado, leido_en) on public.avisos to authenticated;
grant update (leido_en) on public.avisos to authenticated;

create policy avisos_ver    on public.avisos for select to authenticated using (perfil_id = (select auth.uid()));
create policy avisos_marcar on public.avisos for update to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));

-- ===== "Faltan 2" y "Se armó": al sumarse alguien =====================
create or replace function public.avisar_por_inscripcion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  ahora_van integer;
  antes_iban integer;
begin
  select * into ev from public.eventos where id = new.evento_id;
  if not found or ev.cancelado then return new; end if;
  ahora_van := public.cupos_ocupados(new.evento_id);
  antes_iban := ahora_van - new.cupos;

  if antes_iban < ev.minimo and ahora_van >= ev.minimo then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'se_armo', ev.id from public.inscripciones i where i.evento_id = ev.id
      union
      select ev.organizador_id, 'se_armo', ev.id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  elsif antes_iban < ev.minimo - 2 and ahora_van >= ev.minimo - 2 then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'faltan_2', ev.id from public.inscripciones i where i.evento_id = ev.id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  end if;
  return new;
end $$;

revoke execute on function public.avisar_por_inscripcion() from public, anon, authenticated;

create trigger inscripciones_avisar
  after insert on public.inscripciones
  for each row execute function public.avisar_por_inscripcion();

-- ===== "Aprobada" o "rechazada": al revisar unas ganas ================
create or replace function public.avisar_por_revision() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avisos (perfil_id, tipo, evento_id)
    values (new.organizador_id, case new.revision when 'aprobada' then 'aprobada' else 'rechazada' end, new.id)
    on conflict (perfil_id, evento_id, tipo) do nothing;
  return new;
end $$;

revoke execute on function public.avisar_por_revision() from public, anon, authenticated;

create trigger eventos_avisar_revision
  after update of revision on public.eventos
  for each row
  when (old.revision = 'pendiente' and new.revision in ('aprobada','rechazada'))
  execute function public.avisar_por_revision();
