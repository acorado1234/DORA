-- =====================================================================
-- "Van juntos" (1 nov 2026, ítem s4-2).
--
-- Cuando alguien se suma por tu invitación (inscripciones.invitado_por, que
-- ya revisa la base), te llega un aviso: "Mario R. se sumó por tu invitación".
-- Si se suma más de una persona, el aviso se renueva con la última.
-- En Mi semana, quien invitó y quien llegó por la invitación ven "Van juntos"
-- (van_juntos): solo nombre con inicial, solo entre esas dos personas, y
-- solo mientras las dos sigan apuntadas. Sin rankings ni conteos.
--
-- Solo agrega una columna a avisos, un tipo de aviso, dos funciones y un
-- disparador. No toca datos. Segura en vivo.
-- =====================================================================

alter table public.avisos add column sobre_perfil uuid references public.perfiles (id) on delete set null;
comment on column public.avisos.sobre_perfil is 'De quién habla el aviso (por ahora: quién se sumó por tu invitación).';
grant select (sobre_perfil) on public.avisos to authenticated;

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion'));

-- "Ana María Pérez" → "Ana P." (nunca el nombre completo).
create or replace function public.nombre_con_inicial(p_nombre text) returns text
  language sql immutable set search_path = '' as $$
  select split_part(regexp_replace(btrim(p_nombre), '\s+', ' ', 'g'), ' ', 1)
         || case when position(' ' in btrim(p_nombre)) > 0
                 then ' ' || upper(left(regexp_replace(regexp_replace(btrim(p_nombre), '\s+', ' ', 'g'), '^.* ', ''), 1)) || '.'
                 else '' end
$$;

create or replace function public.avisar_por_invitacion() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.invitado_por is not null then
    insert into public.avisos (perfil_id, tipo, evento_id, sobre_perfil)
      values (new.invitado_por, 'por_tu_invitacion', new.evento_id, new.perfil_id)
      on conflict (perfil_id, evento_id, tipo)
      do update set sobre_perfil = excluded.sobre_perfil, creado = now(), leido_en = null;
  end if;
  return new;
end $$;

revoke execute on function public.avisar_por_invitacion() from public, anon, authenticated;

create trigger inscripciones_avisar_invitacion
  after insert on public.inscripciones
  for each row execute function public.avisar_por_invitacion();

-- Con quién vas en cada una de estas ganas: quien te invitó y a quienes invitaste (si siguen apuntados).
create or replace function public.van_juntos(p_eventos uuid[]) returns table (evento_id uuid, nombre text)
  language sql stable security definer set search_path = '' as $$
  select x.evento_id, public.nombre_con_inicial(p.nombre)
  from public.inscripciones x
  join public.perfiles p on p.id = x.invitado_por
  join public.inscripciones y on y.evento_id = x.evento_id and y.perfil_id = x.invitado_por
  where x.perfil_id = auth.uid() and x.evento_id = any (p_eventos)
  union all
  select x.evento_id, public.nombre_con_inicial(p.nombre)
  from public.inscripciones x
  join public.perfiles p on p.id = x.perfil_id
  join public.inscripciones y on y.evento_id = x.evento_id and y.perfil_id = auth.uid()
  where x.invitado_por = auth.uid() and x.evento_id = any (p_eventos)
$$;

revoke execute on function public.van_juntos(uuid[]) from public, anon;
grant execute on function public.van_juntos(uuid[]) to authenticated;
