-- =====================================================================
-- Todos los jueves · base (9 dic 2026, ítem v20261125a): unas ganas que
-- se repiten solas cada semana, con un toque. Las reglas puras ya viven en
-- web/src/dominio/ritmo.ts; esto guarda el ritmo en la base.
--
--   · Columnas eventos.ritmo ('semanal' | 'pausado' | vacío) y
--     eventos.ritmo_saltadas (cuántos "Esta semana no" desde la última vez).
--     Las ve quien tiene sesión (como el resto de eventos). Nadie las escribe
--     directo: solo las funciones de abajo y el trigger.
--   · poner_ritmo(evento): "Hacerlo cada semana" (o retomarlo). Solo quien
--     organizó, si no se canceló, ya terminó y tuvo 3 o más llegadas
--     verificadas. Deja el ritmo en 'semanal' y las saltadas en 0.
--   · saltar_semana_ritmo(evento): "Esta semana no". Suma una saltada sin
--     borrar el ritmo. Devuelve cuántas van.
--   · pausar_ritmo(evento): con dos semanas sin armarse (o cuando quien
--     organiza lo pide) el ritmo queda 'pausado'.
--   · Trigger eventos_seguir_el_ritmo: cuando quien organiza confirma el
--     borrador (ganas nuevas con viene_de = unas ganas con ritmo), el ritmo
--     pasa a las nuevas ('semanal', 0 saltadas) y las anteriores lo sueltan.
--     Así "la última vez" siempre es la que tiene el ritmo.
--
-- Reglas de fuego intactas: DORA nunca publica sola. Las ganas nuevas se
-- crean por el flujo de siempre (validarEvento, mínimos según riesgo, lugar
-- del catálogo, revisión del primer presencial); aquí solo se guarda el ritmo.
--
-- Solo agrega dos columnas (vacías), tres funciones y un trigger. No toca
-- datos. Segura en vivo.
-- =====================================================================

alter table public.eventos
  add column ritmo text check (ritmo in ('semanal', 'pausado')),
  add column ritmo_saltadas smallint not null default 0 check (ritmo_saltadas between 0 and 52);
comment on column public.eventos.ritmo is 'Todos los jueves: semanal o pausado. Vacío = sin ritmo. Solo lo escriben poner_ritmo/pausar_ritmo y el trigger.';
comment on column public.eventos.ritmo_saltadas is 'Cuántos "Esta semana no" desde la última vez. Solo lo escribe saltar_semana_ritmo.';

-- Quien organizó y lo pide sobre ganas suyas, no canceladas.
create or replace function public.ganas_del_ritmo(p_evento uuid) returns public.eventos
  language plpgsql stable security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Entrá a DORA para armarlo.';
  end if;
  select * into ev from public.eventos where id = p_evento;
  if not found or ev.organizador_id <> auth.uid() then
    raise exception 'Solo quien organizó puede hacerlo cada semana.';
  end if;
  if ev.cancelado then
    raise exception 'Esas ganas se cancelaron.';
  end if;
  return ev;
end;
$$;
revoke execute on function public.ganas_del_ritmo(uuid) from public, anon, authenticated;

create or replace function public.poner_ritmo(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype := public.ganas_del_ritmo(p_evento);
begin
  if now() < ev.inicia_en + make_interval(mins => ev.duracion_min) then
    raise exception 'Primero que pase este encuentro.';
  end if;
  if (select count(*) from public.llegadas l where l.evento_id = p_evento and l.verificada) < 3 then
    raise exception 'Hacen falta 3 llegadas verificadas para hacerlo cada semana.';
  end if;
  update public.eventos set ritmo = 'semanal', ritmo_saltadas = 0 where id = p_evento;
end;
$$;
comment on function public.poner_ritmo(uuid) is 'Todos los jueves: "Hacerlo cada semana" o retomarlo. Solo quien organizó, ya pasado y con 3+ llegadas verificadas.';

create or replace function public.saltar_semana_ritmo(p_evento uuid) returns smallint
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype := public.ganas_del_ritmo(p_evento);
  saltadas smallint;
begin
  if ev.ritmo is distinct from 'semanal' then
    raise exception 'Esas ganas no tienen ritmo semanal.';
  end if;
  update public.eventos set ritmo_saltadas = least(ritmo_saltadas + 1, 52)
  where id = p_evento
  returning ritmo_saltadas into saltadas;
  return saltadas;
end;
$$;
comment on function public.saltar_semana_ritmo(uuid) is 'Todos los jueves: "Esta semana no". Salta una semana sin borrar el ritmo.';

create or replace function public.pausar_ritmo(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype := public.ganas_del_ritmo(p_evento);
begin
  if ev.ritmo is null then
    raise exception 'Esas ganas no tienen ritmo.';
  end if;
  update public.eventos set ritmo = 'pausado' where id = p_evento;
end;
$$;
comment on function public.pausar_ritmo(uuid) is 'Todos los jueves: pausa el ritmo (dos semanas sin armarse o cuando quien organiza lo pide).';

revoke execute on function public.poner_ritmo(uuid), public.saltar_semana_ritmo(uuid), public.pausar_ritmo(uuid) from public, anon;
grant execute on function public.poner_ritmo(uuid), public.saltar_semana_ritmo(uuid), public.pausar_ritmo(uuid) to authenticated;

-- El ritmo viaja a las ganas nuevas que vienen de unas con ritmo (viene_de ya
-- quedó revisado: solo apunta a ganas de la misma persona).
create or replace function public.seguir_el_ritmo() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.ritmo := null;
  new.ritmo_saltadas := 0;
  if new.viene_de is not null and exists (
    select 1 from public.eventos e
    where e.id = new.viene_de and e.organizador_id = new.organizador_id and e.ritmo is not null
  ) then
    new.ritmo := 'semanal';
    update public.eventos set ritmo = null, ritmo_saltadas = 0 where id = new.viene_de;
  end if;
  return new;
end;
$$;
revoke execute on function public.seguir_el_ritmo() from public, anon, authenticated;

-- "eventos_s…" corre después de "eventos_revisar_viene_de" (los before van por nombre).
create trigger eventos_seguir_el_ritmo
  before insert on public.eventos
  for each row execute function public.seguir_el_ritmo();
