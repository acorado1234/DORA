-- =====================================================================
-- "Te avisamos" · base (11 dic 2026, ítem s24-1): dónde guardar el permiso
-- de cada teléfono para recibir avisos aunque DORA esté cerrada (Web Push).
--
--   · Tabla suscripciones_aviso: una fila por teléfono o navegador de una
--     persona (endpoint + las dos llaves públicas que da el navegador).
--   · Cada quien agrega, ve y quita SOLO las suyas. Nadie lee las de otra
--     persona; las llaves ni siquiera las lee su dueña: solo el envío,
--     desde el servidor (ítem s24-3).
--   · No se cambian: si el navegador da otras llaves, se quita y se agrega.
--   · Si la cuenta se borra, se van con ella (cascada desde perfiles).
--
-- Solo agrega una tabla y sus permisos. No toca datos. Segura en vivo.
-- =====================================================================

create table public.suscripciones_aviso (
  id         uuid primary key default gen_random_uuid(),
  perfil_id  uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  endpoint   text not null check (endpoint ~ '^https://' and char_length(endpoint) between 20 and 1000),
  p256dh     text not null check (p256dh ~ '^[A-Za-z0-9_=-]{1,200}$'),
  auth       text not null check (auth ~ '^[A-Za-z0-9_=-]{1,200}$'),
  creado_en  timestamptz not null default now(),
  unique (perfil_id, endpoint)
);
comment on table public.suscripciones_aviso is 'Te avisamos: el permiso de cada teléfono para recibir avisos con DORA cerrada. Cada quien solo las suyas; las llaves solo las lee el servidor.';

alter table public.suscripciones_aviso enable row level security;
revoke all on public.suscripciones_aviso from anon, authenticated;
grant select (id, endpoint, creado_en) on public.suscripciones_aviso to authenticated;
grant insert (endpoint, p256dh, auth) on public.suscripciones_aviso to authenticated;
grant delete on public.suscripciones_aviso to authenticated;

create policy suscripciones_ver on public.suscripciones_aviso for select to authenticated
  using (perfil_id = auth.uid());
create policy suscripciones_agregar on public.suscripciones_aviso for insert to authenticated
  with check (perfil_id = auth.uid());
create policy suscripciones_quitar on public.suscripciones_aviso for delete to authenticated
  using (perfil_id = auth.uid());
