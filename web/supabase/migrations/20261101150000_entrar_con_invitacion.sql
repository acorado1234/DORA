-- =====================================================================
-- Entrar a una comunidad "Con invitación" (1 nov 2026, segunda mitad de m02).
--
-- En una comunidad que ya nació y se entra "Con invitación", quien ya es
-- miembro comparte un enlace con su código (?de=xxxxxxxx). Nunca va el id
-- de nadie en el enlace: solo el código.
--   · invitaciones_comunidad: cada código es de una persona y una comunidad.
--     Solo lo crea quien ya es miembro; cada quien ve solo los suyos.
--   · quien_invita_a_comunidad(codigo, comunidad): "Ana M." solo si el
--     código es de esa comunidad y esa persona sigue siendo miembro.
--   · unirme_con_invitacion(comunidad, codigo): la única puerta para entrar
--     con un enlace. Solo comunidades abiertas (nunca una institución) que
--     se entran "Con invitación". Revisa el código en la base.
--
-- Solo agrega una tabla y tres funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.invitaciones_comunidad (
  codigo       text primary key check (codigo ~ '^[a-z0-9]{8}$'),
  perfil_id    uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  comunidad_id uuid not null references public.comunidades (id) on delete cascade,
  creada       timestamptz not null default now(),
  unique (perfil_id, comunidad_id)
);
comment on table public.invitaciones_comunidad is 'Código para entrar a una comunidad "Con invitación" (?de=). Lo crea un miembro; cada quien ve solo los suyos.';

alter table public.invitaciones_comunidad enable row level security;
revoke all on public.invitaciones_comunidad from anon, authenticated;
grant select (codigo, perfil_id, comunidad_id, creada) on public.invitaciones_comunidad to authenticated;
grant insert (codigo, comunidad_id) on public.invitaciones_comunidad to authenticated;

create policy invitaciones_comunidad_ver on public.invitaciones_comunidad for select to authenticated
  using (perfil_id = (select auth.uid()));
create policy invitaciones_comunidad_crear on public.invitaciones_comunidad for insert to authenticated with check (
  perfil_id = (select auth.uid())
  and exists (select 1 from public.miembros m where m.comunidad_id = invitaciones_comunidad.comunidad_id and m.perfil_id = (select auth.uid()))
);

-- Quién invita (perfil), solo si el código es de esa comunidad y la persona sigue siendo miembro.
create or replace function public.invitador_de_comunidad(p_codigo text, p_comunidad uuid) returns uuid
  language sql stable security definer set search_path = '' as $$
  select i.perfil_id from public.invitaciones_comunidad i
  join public.miembros m on m.comunidad_id = i.comunidad_id and m.perfil_id = i.perfil_id
  where i.codigo = p_codigo and i.comunidad_id = p_comunidad
$$;

-- "Ana M.": lo único que ve quien abre el enlace.
create or replace function public.quien_invita_a_comunidad(p_codigo text, p_comunidad uuid) returns text
  language sql stable security definer set search_path = '' as $$
  select public.nombre_con_inicial(p.nombre) from public.perfiles p
  where p.id = public.invitador_de_comunidad(p_codigo, p_comunidad)
$$;

-- Entrar con el enlace. Solo comunidades abiertas que se entran "Con invitación".
create or replace function public.unirme_con_invitacion(p_comunidad uuid, p_codigo text) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
begin
  if yo is null or not exists (select 1 from public.perfiles where id = yo) then
    raise exception 'Para entrar necesitás tu perfil de DORA.';
  end if;
  if not exists (
    select 1 from public.comunidades c
    where c.id = p_comunidad and c.tipo = 'abierta' and c.forma_de_entrar = 'invitacion'
  ) then
    raise exception 'Esta comunidad no se entra con invitación.';
  end if;
  if public.invitador_de_comunidad(p_codigo, p_comunidad) is null then
    raise exception 'Ese enlace ya no sirve. Pedile uno nuevo a quien te invitó.';
  end if;
  insert into public.miembros (comunidad_id, perfil_id) values (p_comunidad, yo)
    on conflict (comunidad_id, perfil_id) do nothing;
end $$;

revoke execute on function public.invitador_de_comunidad(text, uuid) from public, anon, authenticated;
revoke execute on function public.quien_invita_a_comunidad(text, uuid), public.unirme_con_invitacion(uuid, text) from public, anon;
grant execute on function public.quien_invita_a_comunidad(text, uuid), public.unirme_con_invitacion(uuid, text) to authenticated;
