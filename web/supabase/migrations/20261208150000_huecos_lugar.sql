-- =====================================================================
-- Hay mesa (8 dic 2026, ítem s36-1): los huecos que un lugar aprobado le
-- guarda a DORA (una mesa, un día, una hora). Adrián los carga a mano.
--
--   · Tabla huecos_lugar: lugar, cuándo, cuánto dura, cupo y una nota.
--   · Solo un admin crea huecos y los apaga ("Quitar" = activo false).
--     Nadie borra: no hay permiso de delete.
--   · Regla de fuego 2: solo lugares aprobados y activos del catálogo
--     (lo revisa un trigger, porque la llave foránea no ve el estado).
--   · Regla de fuego 1: el cupo va de 5 (mínimo entre desconocidos) a 20.
--   · Quien tiene sesión solo ve huecos activos y futuros; un admin, todos.
--     Quién lo cargó (creado_por) no se le muestra a nadie más que al admin.
--
-- Solo agrega una tabla, un trigger y sus permisos. No toca datos. Segura en vivo.
-- =====================================================================

create table public.huecos_lugar (
  id            uuid primary key default gen_random_uuid(),
  lugar_id      uuid not null references public.lugares (id),
  inicia_en     timestamptz not null,
  duracion_min  integer not null default 60 check (duracion_min between 30 and 300),
  cupo          integer not null check (cupo between 5 and 20),
  nota          text not null default 'Mesa a nombre de DORA' check (char_length(btrim(nota)) between 1 and 80),
  activo        boolean not null default true,
  creado_por    uuid not null default auth.uid() references public.perfiles (id),
  creado_en     timestamptz not null default now()
);
comment on table public.huecos_lugar is 'Hay mesa: huecos que un lugar aprobado le guarda a DORA. Los carga un admin; "Quitar" los apaga, nunca se borran.';
create index huecos_lugar_proximos_idx on public.huecos_lugar (inicia_en) where activo;

-- Un hueco nuevo: lugar aprobado y activo, y en el futuro.
create or replace function public.revisar_hueco_lugar() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.lugares where id = new.lugar_id and activo and estado = 'aprobado') then
    raise exception 'Elegí un lugar que ya esté en el catálogo.';
  end if;
  if new.inicia_en <= now() then
    raise exception 'Elegí un día y una hora que todavía no hayan pasado.';
  end if;
  return new;
end;
$$;

create trigger huecos_lugar_revisar before insert on public.huecos_lugar
  for each row execute function public.revisar_hueco_lugar();

alter table public.huecos_lugar enable row level security;
revoke all on public.huecos_lugar from anon, authenticated;
grant select (id, lugar_id, inicia_en, duracion_min, cupo, nota, activo, creado_en) on public.huecos_lugar to authenticated;
grant insert (lugar_id, inicia_en, duracion_min, cupo, nota) on public.huecos_lugar to authenticated;
grant update (activo) on public.huecos_lugar to authenticated;

create policy huecos_lugar_ver on public.huecos_lugar for select to authenticated
  using ((activo and inicia_en > now()) or public.es_admin());
create policy huecos_lugar_crear on public.huecos_lugar for insert to authenticated
  with check (public.es_admin() and creado_por = (select auth.uid()));
create policy huecos_lugar_quitar on public.huecos_lugar for update to authenticated
  using (public.es_admin()) with check (public.es_admin());

revoke execute on function public.revisar_hueco_lugar() from public, anon, authenticated;
