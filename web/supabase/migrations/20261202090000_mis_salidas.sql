-- =====================================================================
-- MIS SALIDAS (s26-1, 2 dic 2026): el diario de salidas con fotos.
--
-- Decisión de Adrián (a20261120pokemongo): se documenta todo lo que hacés,
-- con DORA o sin DORA, también de antes. Por eso:
--   · salidas: una por día (la arma dominio/salidas.ts al agrupar fotos);
--     título, fecha (null = "sin fecha"), lugar en texto y, si fue en
--     DORA, el encuentro. Sin tope.
--   · salida_fotos: las fotos, en el bucket PRIVADO "salidas"
--     (<perfil>/<salida>/<nombre>.jpg|webp, 2 MB máx.), se bajan solo con
--     enlace firmado. El teléfono ya las manda sin EXIF ni GPS.
--   · Cada quien crea, edita y borra SOLO lo suyo.
--   · Las ve la propia persona y, si las dos son 18+, cualquiera con
--     sesión. Una cuenta de estudiante (13 a 17) solo se ve a sí misma:
--     hoy todo perfil confirmó 18+ (confirmo_mayoria_en), así que una
--     cuenta sin perfil 18+ no ve nada de nadie (docs/SEGURIDAD.md).
--   · "Verificada" NO es columna: la calcula salida_verificada() con la
--     llegada verificada de esa persona a ese encuentro (sin cancelar).
--     Lo que no es de DORA nunca suma a números de perfil, panel ni
--     métricas: esas cifras solo leen llegadas verificadas.
-- Solo agrega: dos tablas, un bucket, políticas y funciones. No toca datos.
-- =====================================================================

-- ¿Esta persona confirmó ser mayor de edad? (perfil con confirmo_mayoria_en)
create or replace function public.es_adulto(p_perfil uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = p_perfil and confirmo_mayoria_en is not null)
$$;

-- ¿Puedo ver las salidas de esta persona? Las mías siempre; las de otra,
-- solo si las dos somos 18+.
create or replace function public.puede_ver_salidas(p_perfil uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and (
    p_perfil = (select auth.uid())
    or (public.es_adulto((select auth.uid())) and public.es_adulto(p_perfil))
  )
$$;

revoke execute on function public.es_adulto(uuid) from public, anon;
grant execute on function public.es_adulto(uuid) to authenticated;
revoke execute on function public.puede_ver_salidas(uuid) from public, anon;
grant execute on function public.puede_ver_salidas(uuid) to authenticated;

create table public.salidas (
  id          uuid primary key default gen_random_uuid(),
  perfil_id   uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  titulo      text not null check (char_length(btrim(titulo)) between 1 and 80),
  fecha       date,
  lugar_texto text check (lugar_texto is null or char_length(btrim(lugar_texto)) between 1 and 80),
  evento_id   uuid references public.eventos (id) on delete set null,
  creado      timestamptz not null default now()
);
comment on table public.salidas is 'Mis salidas: lo que la persona hizo, con DORA o sin DORA. Una por día; fecha null = sin fecha.';
comment on column public.salidas.evento_id is 'Si fue en DORA. Verificada la calcula salida_verificada(), nunca se escribe.';
create index salidas_perfil_idx on public.salidas (perfil_id, fecha desc nulls last);

alter table public.salidas enable row level security;
revoke all on public.salidas from anon, authenticated;
grant select (id, perfil_id, titulo, fecha, lugar_texto, evento_id, creado) on public.salidas to authenticated;
grant insert (titulo, fecha, lugar_texto, evento_id) on public.salidas to authenticated;
grant update (titulo, fecha, lugar_texto, evento_id) on public.salidas to authenticated;
grant delete on public.salidas to authenticated;

create policy salidas_ver on public.salidas for select to authenticated
  using (public.puede_ver_salidas(perfil_id));
create policy salidas_crear on public.salidas for insert to authenticated
  with check (perfil_id = (select auth.uid()));
create policy salidas_editar on public.salidas for update to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));
create policy salidas_borrar on public.salidas for delete to authenticated
  using (perfil_id = (select auth.uid()));

create table public.salida_fotos (
  id        uuid primary key default gen_random_uuid(),
  salida_id uuid not null references public.salidas (id) on delete cascade,
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  ruta      text not null unique,
  orden     smallint not null default 0 check (orden between 0 and 999),
  creado    timestamptz not null default now(),
  constraint salida_fotos_ruta_propia check (
    ruta ~ ('^' || perfil_id::text || '/' || salida_id::text || '/[A-Za-z0-9_-]{1,64}\.(jpg|webp)$')
  )
);
comment on table public.salida_fotos is 'Fotos de una salida, en el bucket privado salidas: <perfil>/<salida>/<nombre>.jpg|webp.';
create index salida_fotos_salida_idx on public.salida_fotos (salida_id, orden);

alter table public.salida_fotos enable row level security;
revoke all on public.salida_fotos from anon, authenticated;
grant select (id, salida_id, perfil_id, ruta, orden, creado) on public.salida_fotos to authenticated;
grant insert (salida_id, ruta, orden) on public.salida_fotos to authenticated;
grant update (orden) on public.salida_fotos to authenticated;
grant delete on public.salida_fotos to authenticated;

create policy salida_fotos_ver on public.salida_fotos for select to authenticated
  using (public.puede_ver_salidas(perfil_id));
create policy salida_fotos_subir on public.salida_fotos for insert to authenticated with check (
  perfil_id = (select auth.uid())
  and exists (select 1 from public.salidas s where s.id = salida_id and s.perfil_id = (select auth.uid()))
);
create policy salida_fotos_ordenar on public.salida_fotos for update to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));
create policy salida_fotos_quitar on public.salida_fotos for delete to authenticated
  using (perfil_id = (select auth.uid()));

-- ✓ Verificada: la salida es de un encuentro de DORA sin cancelar al que
-- esa persona llegó con "Ya llegué" verificado. Solo si podés ver la salida.
create or replace function public.salida_verificada(p_salida uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.salidas s
    join public.eventos e on e.id = s.evento_id and not e.cancelado
    join public.llegadas l on l.evento_id = s.evento_id and l.perfil_id = s.perfil_id and l.verificada
    where s.id = p_salida and public.puede_ver_salidas(s.perfil_id)
  )
$$;

revoke execute on function public.salida_verificada(uuid) from public, anon;
grant execute on function public.salida_verificada(uuid) to authenticated;

-- El bucket: privado, 2 MB, solo fotos ya comprimidas en el teléfono.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('salidas', 'salidas', false, 2097152, array['image/jpeg', 'image/webp'])
  on conflict (id) do nothing;

-- Se sube solo a la carpeta propia y a una salida propia.
create policy salidas_archivo_subir on storage.objects for insert to authenticated with check (
  bucket_id = 'salidas'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.salidas s
    where s.id::text = (storage.foldername(name))[2] and s.perfil_id = (select auth.uid())
  )
);
-- Se baja solo si la fila de la foto se ve (las reglas de arriba deciden).
create policy salidas_archivo_ver on storage.objects for select to authenticated using (
  bucket_id = 'salidas'
  and exists (select 1 from public.salida_fotos f where f.ruta = name)
);
create policy salidas_archivo_quitar on storage.objects for delete to authenticated using (
  bucket_id = 'salidas'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
