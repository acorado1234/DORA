-- =====================================================================
-- "Yo lo llevo" (9 dic 2026, ítem s43-1): unas ganas dicen qué hace falta
-- (un balón, un tablero) y una sola persona que va lo toma.
--
--   · Tabla eventos_hace_falta, una fila por ganas: la cosa (1 a 24
--     letras, sin números ni enlaces) y quién la lleva. Va aparte de
--     eventos, como eventos_enlaces: así solo la ve quien va, quien
--     organiza y un admin (puede_ver_inscritos). Nunca la vista pública.
--   · Solo quien organiza pone, cambia o quita la cosa. Igual que la
--     descripción, se puede cambiar después; si cambia, se suelta.
--   · Quién la lleva solo se toca con llevar_lo_que_hace_falta() y
--     soltar_lo_que_hace_falta(): hay que estar inscrito y la toma una
--     sola persona (la segunda recibe un mensaje amable).
--   · "Ya no voy" (borrar la inscripción) la suelta sola.
--
-- Solo agrega una tabla, dos funciones, dos triggers y sus permisos.
-- No toca datos. Segura en vivo.
-- =====================================================================

create table public.eventos_hace_falta (
  evento_id      uuid primary key references public.eventos (id) on delete cascade,
  cosa           text not null check (
                   char_length(btrim(cosa)) between 1 and 24
                   and cosa !~ '[0-9@/:]'
                   and cosa !~* '(www|\.(com|gt|net|org|me|ly|io))'
                 ),
  lleva_id       uuid references public.perfiles (id) on delete set null,
  tomado_en      timestamptz,
  actualizado_en timestamptz not null default now()
);
comment on table public.eventos_hace_falta is 'Yo lo llevo: qué hace falta en unas ganas y quién lo lleva (una sola persona). Solo la ve quien va.';
create index eventos_hace_falta_lleva_idx on public.eventos_hace_falta (lleva_id) where lleva_id is not null;

-- Si quien organiza cambia la cosa, nadie la lleva todavía.
create or replace function public.soltar_si_cambia_la_cosa() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if new.cosa is distinct from old.cosa then
    new.lleva_id := null;
    new.tomado_en := null;
  end if;
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger eventos_hace_falta_cambia before update of cosa on public.eventos_hace_falta
  for each row execute function public.soltar_si_cambia_la_cosa();

-- "Ya no voy": si llevaba la cosa, queda libre para otra persona.
create or replace function public.soltar_al_salir() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  update public.eventos_hace_falta set lleva_id = null, tomado_en = null
  where evento_id = old.evento_id and lleva_id = old.perfil_id;
  return old;
end;
$$;

create trigger inscripciones_soltar_lo_que_llevaba after delete on public.inscripciones
  for each row execute function public.soltar_al_salir();

alter table public.eventos_hace_falta enable row level security;
revoke all on public.eventos_hace_falta from anon, authenticated;
grant select (evento_id, cosa, lleva_id, tomado_en) on public.eventos_hace_falta to authenticated;
grant insert (evento_id, cosa) on public.eventos_hace_falta to authenticated;
grant update (cosa) on public.eventos_hace_falta to authenticated;
grant delete on public.eventos_hace_falta to authenticated;

create policy hace_falta_ver on public.eventos_hace_falta for select to authenticated
  using (public.puede_ver_inscritos(evento_id));
create policy hace_falta_poner on public.eventos_hace_falta for insert to authenticated
  with check (public.es_organizador(evento_id));
create policy hace_falta_cambiar on public.eventos_hace_falta for update to authenticated
  using (public.es_organizador(evento_id)) with check (public.es_organizador(evento_id));
create policy hace_falta_quitar on public.eventos_hace_falta for delete to authenticated
  using (public.es_organizador(evento_id));

-- "Yo lo llevo": solo quien está inscrito, y solo si nadie la lleva.
create or replace function public.llevar_lo_que_hace_falta(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.esta_inscrito(p_evento) then
    raise exception 'Sumate a las ganas para llevarlo.';
  end if;
  update public.eventos_hace_falta set lleva_id = auth.uid(), tomado_en = now()
  where evento_id = p_evento and lleva_id is null;
  if not found then
    if exists (select 1 from public.eventos_hace_falta where evento_id = p_evento) then
      raise exception 'Ya lo lleva alguien más. Igual podés ir: no hace falta llevar nada.';
    end if;
    raise exception 'Estas ganas ya no piden nada.';
  end if;
end;
$$;

-- "Ya no lo llevo": solo quien la lleva la suelta.
create or replace function public.soltar_lo_que_hace_falta(p_evento uuid) returns void
  language sql security definer set search_path = '' as $$
  update public.eventos_hace_falta set lleva_id = null, tomado_en = null
  where evento_id = p_evento and lleva_id = auth.uid()
$$;

revoke execute on function public.soltar_si_cambia_la_cosa(), public.soltar_al_salir() from public, anon, authenticated;
revoke execute on function public.llevar_lo_que_hace_falta(uuid), public.soltar_lo_que_hace_falta(uuid) from public, anon;
grant execute on function public.llevar_lo_que_hace_falta(uuid), public.soltar_lo_que_hace_falta(uuid) to authenticated;
