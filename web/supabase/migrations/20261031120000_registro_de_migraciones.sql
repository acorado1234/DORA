-- =====================================================================
-- Registro de migraciones de la fusión automática (decisión de Adrián, 31 oct 2026).
--
-- Desde ahora, cuando un PR del equipo pasa todas las pruebas, GitHub corre
-- solo el SQL nuevo en Supabase y después fusiona (.github/workflows/fusion-automatica.yml).
-- Esta tabla anota cada archivo que ya corrió, para que nunca corra dos veces.
--
-- Vive en un esquema aparte (dora_ci) que la app no expone: anon y
-- authenticated no lo ven ni lo tocan. RLS encendido y sin políticas.
-- No toca datos. Segura de correr en vivo.
-- =====================================================================

create schema if not exists dora_ci;
revoke all on schema dora_ci from public, anon, authenticated;

create table if not exists dora_ci.migraciones (
  archivo text primary key,
  aplicada_en timestamptz not null default now()
);
alter table dora_ci.migraciones enable row level security;
revoke all on dora_ci.migraciones from public, anon, authenticated;

comment on table dora_ci.migraciones is 'Archivos de web/supabase/migrations que la fusión automática ya corrió en el Supabase real.';
