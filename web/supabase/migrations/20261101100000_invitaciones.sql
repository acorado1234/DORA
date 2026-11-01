-- =====================================================================
-- "Te invitó Ana" (1 nov 2026, ítem s4-1).
--
-- Quien ya va a unas ganas comparte un enlace con su código (?de=xxxxxxxx).
-- Nunca va el id de nadie en el enlace: solo el código.
--   · invitaciones: cada código es de una persona y unas ganas. Cada quien
--     crea y ve solo los suyos.
--   · quien_invita(codigo): "Ana M." solo si el código existe y esa persona
--     sigue apuntada a esas ganas. Nada más (ni id ni apellido).
--   · inscripciones.invitado_por: al sumarse con un código válido queda
--     quién invitó. Lo revisa la base (si el código no corresponde, queda
--     vacío). Esta columna no la lee nadie desde la app: solo funciones.
--
-- Solo agrega una tabla, una columna, tres funciones y un disparador; y deja
-- de dar permiso para leer inscripciones completas (solo las columnas de
-- siempre). No toca datos. Segura en vivo.
-- =====================================================================

create table public.invitaciones (
  codigo    text primary key check (codigo ~ '^[a-z0-9]{8}$'),
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  evento_id uuid not null references public.eventos (id) on delete cascade,
  creada    timestamptz not null default now(),
  unique (perfil_id, evento_id)
);
comment on table public.invitaciones is 'Código para invitar a unas ganas (?de=). Cada quien ve solo los suyos; quien_invita da solo el nombre con inicial.';

alter table public.invitaciones enable row level security;
revoke all on public.invitaciones from anon, authenticated;
grant select (codigo, perfil_id, evento_id, creada) on public.invitaciones to authenticated;
grant insert (codigo, evento_id) on public.invitaciones to authenticated;

create policy invitaciones_ver on public.invitaciones for select to authenticated using (perfil_id = (select auth.uid()));
create policy invitaciones_crear on public.invitaciones for insert to authenticated with check (
  perfil_id = (select auth.uid()) and public.esta_inscrito(evento_id)
);

-- Quién invitó (perfil), solo si el código es de esas ganas y esa persona sigue apuntada.
create or replace function public.invitador_de(p_codigo text, p_evento uuid) returns uuid
  language sql stable security definer set search_path = '' as $$
  select i.perfil_id from public.invitaciones i
  join public.inscripciones x on x.evento_id = i.evento_id and x.perfil_id = i.perfil_id
  where i.codigo = p_codigo and i.evento_id = p_evento
$$;

-- "Ana M.": lo único que ve quien abre el enlace.
create or replace function public.quien_invita(p_codigo text, p_evento uuid) returns text
  language sql stable security definer set search_path = '' as $$
  select split_part(btrim(p.nombre), ' ', 1)
         || case when position(' ' in btrim(p.nombre)) > 0
                 then ' ' || upper(left(regexp_replace(btrim(p.nombre), '^.* ', ''), 1)) || '.'
                 else '' end
  from public.perfiles p
  where p.id = public.invitador_de(p_codigo, p_evento)
$$;

revoke execute on function public.invitador_de(text, uuid), public.quien_invita(text, uuid) from public, anon;
grant execute on function public.invitador_de(text, uuid), public.quien_invita(text, uuid) to authenticated;

-- Quién te invitó, en tu inscripción. La app no la lee; solo la escriben al sumarse.
alter table public.inscripciones add column invitado_por uuid references public.perfiles (id) on delete set null;

revoke select on public.inscripciones from authenticated;
grant select (evento_id, perfil_id, cupos, creada) on public.inscripciones to authenticated;
grant insert (invitado_por) on public.inscripciones to authenticated;

create or replace function public.revisar_invitado_por() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.invitado_por is not null and (
    new.invitado_por = new.perfil_id
    or not exists (
      select 1 from public.invitaciones i
      join public.inscripciones x on x.evento_id = i.evento_id and x.perfil_id = i.perfil_id
      where i.perfil_id = new.invitado_por and i.evento_id = new.evento_id
    )
  ) then
    new.invitado_por := null;
  end if;
  return new;
end $$;

revoke execute on function public.revisar_invitado_por() from public, anon, authenticated;

create trigger inscripciones_revisar_invitado
  before insert on public.inscripciones
  for each row execute function public.revisar_invitado_por();
