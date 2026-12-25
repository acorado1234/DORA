-- =====================================================================
-- "Horas de DORA" (1/2) · s7-1, 25 dic 2026.
--
-- DORA guía como líder ("libertad con dirección", docs/VISION.md): por zona,
-- unas pocas horas fijas de la semana en que conviene tirar ganas, para que
-- la gente coincida. Aquí solo la base; los botones en "Tengo ganas de…" y
-- "Cerca primero" vienen en s7-2.
--
-- Arranca VACÍA: no se siembran horas inventadas. Las carga Adrián desde
-- /admin/horas cuando elija las de la primera zona.
--
-- Quien tiene sesión las lee; solo un admin las crea y las apaga o enciende.
-- Máximo 4 activas por zona (lo frena la base). Solo agrega: una tabla, su
-- índice, una función y su trigger. No toca datos. Segura en vivo.
-- =====================================================================

create table public.horas_dora (
  id          uuid primary key default gen_random_uuid(),
  zona        text not null check (zona in (
    'Zona 1','Zona 2','Zona 3','Zona 4','Zona 5','Zona 6','Zona 7','Zona 8','Zona 9',
    'Zona 10','Zona 11','Zona 12','Zona 13','Zona 14','Zona 15','Zona 16','Zona 17','Zona 18',
    'Mixco','Villa Nueva','San Miguel Petapa','Santa Catarina Pinula','Antigua'
  )),
  dia_semana  smallint not null check (dia_semana between 0 and 6),
  hora        time not null check (extract(second from hora) = 0),
  activa      boolean not null default true,
  creado      timestamptz not null default now(),
  constraint horas_dora_sin_repetir unique (zona, dia_semana, hora)
);
comment on table public.horas_dora is 'Horas de DORA: por zona, las horas fijas de la semana (0 = domingo, hora de Guatemala) en que conviene tirar ganas. La leen quienes tienen sesión; solo admins la cambian. Máximo 4 activas por zona.';

alter table public.horas_dora enable row level security;

create policy horas_dora_leer on public.horas_dora
  for select to authenticated using (true);
create policy horas_dora_crear on public.horas_dora
  for insert to authenticated with check (public.es_admin());
create policy horas_dora_cambiar on public.horas_dora
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

revoke all on public.horas_dora from anon, authenticated;
grant select on public.horas_dora to authenticated;
grant insert (zona, dia_semana, hora) on public.horas_dora to authenticated;
grant update (activa) on public.horas_dora to authenticated;

-- Máximo 4 activas por zona. El candado por zona evita que dos admins a la
-- vez pasen el tope.
create or replace function public.horas_dora_tope_por_zona()
  returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not new.activa then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext('horas_dora:' || new.zona));
  if (select count(*) from public.horas_dora h
      where h.zona = new.zona and h.activa and h.id <> new.id) >= 4 then
    raise exception 'Una zona tiene máximo 4 horas de DORA activas'
      using errcode = 'check_violation', constraint = 'horas_dora_tope_por_zona';
  end if;
  return new;
end;
$$;
revoke execute on function public.horas_dora_tope_por_zona() from public;

create trigger horas_dora_tope_por_zona
  before insert or update of activa on public.horas_dora
  for each row execute function public.horas_dora_tope_por_zona();
