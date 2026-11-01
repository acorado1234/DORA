-- =====================================================================
-- Lugares desde el mapa (decisión de Adrián, 31 oct 2026).
--
-- Nadie carga lugares a mano. Quien organiza busca el lugar en
-- OpenStreetMap (sin Google, sin claves ni cobros) y lo elige. Si el lugar
-- ya está en el catálogo, se usa; si no, entra solo "en revisión" con sus
-- ganas, y al aprobarlas una persona de DORA, el lugar queda para todos.
--
--   · lugares: estado, quién lo propuso, su id de OpenStreetMap, su tipo en
--     OSM y las coordenadas DEL LUGAR (para el futuro "Ya llegué"; nunca
--     coordenadas de personas). Los que ya existen quedan 'aprobado'.
--   · proponer_lugar(): la única puerta para proponer. Solo tipos públicos
--     con gente y encargado (regla de fuego 2), sin duplicados y con tope.
--   · Un lugar en revisión solo lo ven quien lo propuso, quien arma ganas
--     ahí y un admin. Nadie ve quién propuso un lugar.
--   · Unas ganas en un lugar nuevo nacen "pendiente" aunque quien organiza
--     ya tenga presenciales aprobados. aprobar_evento aprueba también el lugar.
--
-- Solo agrega: columnas nuevas con valor por defecto, una función y
-- reemplazos de funciones que mantienen todo lo de antes. Segura en vivo.
-- =====================================================================

alter table public.lugares
  add column estado        text not null default 'aprobado' check (estado in ('en_revision','aprobado','rechazado')),
  add column propuesto_por uuid references public.perfiles (id) on delete set null,
  add column osm_id        text check (osm_id is null or osm_id ~ '^(node|way|relation)/[0-9]{1,15}$'),
  add column tipo_osm      text check (tipo_osm is null or char_length(tipo_osm) <= 60),
  add column latitud       double precision check (latitud is null or latitud between 13.5 and 18),
  add column longitud      double precision check (longitud is null or longitud between -92.5 and -88);

create unique index lugares_osm_id_unico on public.lugares (osm_id) where osm_id is not null;
create index lugares_en_revision_idx on public.lugares (creado) where estado = 'en_revision';

comment on table public.lugares is 'Lugares públicos, con gente y encargado, donde se puede hacer un evento presencial. Entran desde el buscador de OpenStreetMap (en revisión) o los agrega un admin.';
comment on column public.lugares.estado is 'en_revision: lo propuso alguien al armar unas ganas; aprobado: está en el catálogo; rechazado: no se puede usar.';
comment on column public.lugares.osm_id is 'Id en OpenStreetMap (node/123, way/456). Evita duplicados.';
comment on column public.lugares.latitud is 'Coordenadas del LUGAR, no de personas. Para el futuro "Ya llegué" verificado en el teléfono.';

-- Nadie ve quién propuso un lugar: se lee todo menos propuesto_por.
revoke select on public.lugares from authenticated;
grant select (id, nombre, tipo, direccion, zona, comunidad_id, nivel, se_consume, activo, creado,
              estado, osm_id, tipo_osm, latitud, longitud)
  on public.lugares to authenticated;

drop policy lugares_ver on public.lugares;
create policy lugares_ver on public.lugares for select to authenticated using (
  (activo and estado = 'aprobado')
  or propuesto_por = (select auth.uid())
  or public.es_admin()
  or exists (select 1 from public.eventos e where e.lugar_id = lugares.id and e.organizador_id = (select auth.uid()))
);

-- ===== proponer un lugar del mapa ======================================
create or replace function public.proponer_lugar(
  p_osm_id text, p_nombre text, p_tipo_osm text, p_direccion text, p_zona text,
  p_latitud double precision, p_longitud double precision
) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  existente public.lugares%rowtype;
  tipo_dora text;
  esperando integer;
  nuevo uuid;
begin
  if yo is null or not exists (select 1 from public.perfiles where id = yo) then
    raise exception 'Para proponer un lugar necesitás tu perfil de DORA.';
  end if;

  select * into existente from public.lugares where osm_id = p_osm_id;
  if found then
    if existente.estado = 'rechazado' or not existente.activo then
      raise exception 'Ese lugar no está disponible en DORA. Elegí otro lugar público.';
    end if;
    return existente.id;
  end if;

  -- Regla de fuego 2: solo lugares públicos con gente y encargado.
  tipo_dora := case p_tipo_osm
    when 'amenity=cafe' then 'cafe'
    when 'amenity=restaurant' then 'cafe'
    when 'amenity=library' then 'biblioteca'
    when 'amenity=university' then 'institucion'
    when 'amenity=college' then 'institucion'
    when 'office=coworking' then 'coworking'
    when 'amenity=coworking_space' then 'coworking'
    when 'leisure=park' then 'municipal'
    when 'shop=mall' then 'otro'
    when 'tourism=museum' then 'otro'
    when 'leisure=fitness_centre' then 'otro'
    else null
  end;
  if tipo_dora is null then
    raise exception 'DORA solo acepta lugares públicos con gente y encargado: cafés, restaurantes, centros comerciales, bibliotecas, universidades, coworkings, museos, gimnasios o parques.';
  end if;

  select count(*) into esperando from public.lugares where propuesto_por = yo and estado = 'en_revision';
  if esperando >= 5 then
    raise exception 'Ya tenés 5 lugares esperando revisión. Esperá a que los revisemos.';
  end if;

  insert into public.lugares (nombre, tipo, direccion, zona, se_consume, estado, propuesto_por, osm_id, tipo_osm, latitud, longitud)
    values (btrim(p_nombre), tipo_dora, btrim(p_direccion), nullif(btrim(coalesce(p_zona, '')), ''), tipo_dora = 'cafe',
            'en_revision', yo, p_osm_id, p_tipo_osm, p_latitud, p_longitud)
    returning id into nuevo;
  return nuevo;
end $$;

revoke execute on function public.proponer_lugar(text, text, text, text, text, double precision, double precision) from public, anon;
grant execute on function public.proponer_lugar(text, text, text, text, text, double precision, double precision) to authenticated;

-- ===== eventos: un lugar nuevo siempre pasa por revisión ===============
create or replace function public.revisar_evento() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  estado_lugar text;
begin
  if new.modalidad = 'presencial' then
    select estado into estado_lugar from public.lugares where id = new.lugar_id and activo;
    if estado_lugar is null or estado_lugar = 'rechazado' then
      raise exception 'Un evento presencial solo se hace en un lugar del catálogo de DORA.';
    end if;
  end if;

  if tg_op = 'INSERT' then
    new.revision := 'no_requiere';
    if new.modalidad = 'presencial' and not exists (
      select 1 from public.eventos
      where organizador_id = new.organizador_id and modalidad = 'presencial' and revision = 'aprobada'
    ) then
      if new.proposito is null or char_length(btrim(new.proposito)) < 20 then
        raise exception 'Tu primer presencial lo revisa una persona de DORA: contanos por qué y para quién es.';
      end if;
      new.revision := 'pendiente';
    end if;
    if new.modalidad = 'presencial' and estado_lugar = 'en_revision' then
      new.revision := 'pendiente';
    end if;
  elsif estado_lugar = 'en_revision' and new.lugar_id is distinct from old.lugar_id then
    raise exception 'Para usar un lugar nuevo, armá otras ganas: así lo revisamos antes.';
  end if;
  return new;
end $$;

-- Aprobar unas ganas aprueba también su lugar nuevo: queda en el catálogo para todos.
create or replace function public.aprobar_evento(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  su_lugar uuid;
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa eventos.'; end if;
  update public.eventos set revision = 'aprobada' where id = p_evento and revision = 'pendiente'
    returning lugar_id into su_lugar;
  if not found then raise exception 'Ese evento no está esperando revisión.'; end if;
  update public.lugares set estado = 'aprobado' where id = su_lugar and estado = 'en_revision';
end $$;
