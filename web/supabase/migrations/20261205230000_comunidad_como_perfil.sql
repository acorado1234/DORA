-- =====================================================================
-- LA COMUNIDAD ES EL FEED; LA PERSONA, UNA TARJETA (5 dic 2026, a20261205diseno).
--
-- Decisión de Adrián (rediseño "Noche viva"):
--   · La comunidad tiene perfil tipo Instagram/TikTok: publicaciones con
--     fotos y "me gusta", seguidores, miembros y encuentros. Botones
--     Unirme + Seguir. El fondo de sus pantallas sale de sus fotos.
--   · La persona tiene perfil tipo Tinder: fotos, nombre, una frase e
--     intereses. SIN seguidores: solo las comunidades se siguen.
--
-- Qué agrega:
--   · publicaciones.alcance = 'perfil': lo que una comunidad ABIERTA
--     publica en su perfil. Lo publica un miembro; lo ve cualquier persona
--     18+ con sesión (nunca sin sesión, nunca de una institución: ahí hay
--     menores). Puede ir sin texto (solo fotos). Reportar, ocultar y el
--     tope de 10 por hora ya existían y aplican igual.
--   · publicacion_fotos + bucket privado "comunidades"
--     (<comunidad>/<publicación>/<nombre>.jpg|webp, 2 MB, hasta 10 por
--     publicación). Enlace firmado; se ve solo si se ve la publicación.
--   · me_gusta: uno por persona y publicación. Nadie ve quién dio me gusta
--     (solo el suyo); el total lo lleva publicaciones.me_gusta (lo cuenta
--     la base, nadie lo escribe).
--   · seguidores: seguir una comunidad abierta (18+). Nadie ve quién sigue
--     a quién; el total sale de numeros_de_comunidad().
--   · numeros_de_comunidad(): seguidores, miembros, encuentros que se
--     armaron y ya pasaron, y publicaciones del perfil.
--   · perfiles.frase (1 a 140 letras) y perfil_fotos + bucket privado
--     "perfiles" (<perfil>/<nombre>.jpg|webp, hasta 6). Las ve la propia
--     persona y, si las dos son 18+, cualquiera con sesión (igual que
--     Mis salidas: puede_ver_salidas).
-- Solo agrega: columnas, tablas, buckets, políticas y funciones. No toca datos.
-- =====================================================================

-- ===== publicaciones: el perfil de la comunidad =======================
alter table public.publicaciones drop constraint publicaciones_alcance_check;
alter table public.publicaciones add constraint publicaciones_alcance_check
  check (alcance in ('publico', 'comunidad', 'perfil'));
alter table public.publicaciones add constraint publicaciones_perfil_con_comunidad
  check (alcance <> 'perfil' or comunidad_id is not null);

-- En el perfil se puede publicar solo fotos; en el muro sigue haciendo falta texto.
alter table public.publicaciones alter column texto drop not null;
alter table public.publicaciones add constraint publicaciones_texto_segun_alcance
  check (texto is not null or alcance = 'perfil');

alter table public.publicaciones add column me_gusta integer not null default 0 check (me_gusta >= 0);
comment on column public.publicaciones.me_gusta is 'Cuántos "me gusta" tiene. Lo lleva la base (contar_me_gusta); nadie lo escribe.';
create index publicaciones_perfil_idx on public.publicaciones (comunidad_id, creada desc) where alcance = 'perfil';

drop policy publicaciones_ver on public.publicaciones;
create policy publicaciones_ver on public.publicaciones for select to authenticated using (
  autor_id = (select auth.uid())
  or public.es_admin()
  or (not oculta and (
    alcance = 'publico'
    or public.es_miembro(comunidad_id)
    or (alcance = 'perfil' and public.es_adulto((select auth.uid())))
  ))
);

-- En el perfil publica solo un miembro de una comunidad abierta (nunca de una institución).
create policy publicaciones_perfil_solo_abiertas on public.publicaciones as restrictive for insert to authenticated with check (
  alcance <> 'perfil'
  or exists (select 1 from public.comunidades c where c.id = comunidad_id and c.tipo = 'abierta')
);

-- ===== fotos de las publicaciones =====================================
create table public.publicacion_fotos (
  id             uuid primary key default gen_random_uuid(),
  publicacion_id uuid not null references public.publicaciones (id) on delete cascade,
  comunidad_id   uuid not null references public.comunidades (id) on delete cascade,
  autor_id       uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  ruta           text not null unique,
  orden          smallint not null default 0 check (orden between 0 and 9),
  creado         timestamptz not null default now(),
  constraint publicacion_fotos_ruta_propia check (
    ruta ~ ('^' || comunidad_id::text || '/' || publicacion_id::text || '/[A-Za-z0-9_-]{1,64}\.(jpg|webp)$')
  )
);
comment on table public.publicacion_fotos is 'Fotos de una publicación del perfil de una comunidad, en el bucket privado comunidades.';
create index publicacion_fotos_publicacion_idx on public.publicacion_fotos (publicacion_id, orden);
create index publicacion_fotos_comunidad_idx on public.publicacion_fotos (comunidad_id, creado desc);

alter table public.publicacion_fotos enable row level security;
revoke all on public.publicacion_fotos from anon, authenticated;
grant select (id, publicacion_id, comunidad_id, autor_id, ruta, orden, creado) on public.publicacion_fotos to authenticated;
grant insert (publicacion_id, comunidad_id, ruta, orden) on public.publicacion_fotos to authenticated;
grant delete on public.publicacion_fotos to authenticated;

-- ¿Es una publicación mía del perfil de esa comunidad? (para subirle fotos)
create or replace function public.es_mi_publicacion_de_perfil(p_publicacion uuid, p_comunidad uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.publicaciones p
    where p.id = p_publicacion and p.comunidad_id = p_comunidad
      and p.alcance = 'perfil' and p.autor_id = (select auth.uid())
  )
$$;
revoke execute on function public.es_mi_publicacion_de_perfil(uuid, uuid) from public, anon;
grant execute on function public.es_mi_publicacion_de_perfil(uuid, uuid) to authenticated;

create policy publicacion_fotos_ver on public.publicacion_fotos for select to authenticated
  using (exists (select 1 from public.publicaciones p where p.id = publicacion_id));
create policy publicacion_fotos_subir on public.publicacion_fotos for insert to authenticated with check (
  autor_id = (select auth.uid())
  and public.es_mi_publicacion_de_perfil(publicacion_id, comunidad_id)
);
create policy publicacion_fotos_quitar on public.publicacion_fotos for delete to authenticated
  using (autor_id = (select auth.uid()));

-- Hasta 10 fotos por publicación.
create or replace function public.tope_de_fotos_por_publicacion() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.publicacion_fotos where publicacion_id = new.publicacion_id) >= 10 then
    raise exception 'Una publicación lleva hasta 10 fotos.';
  end if;
  return new;
end $$;
revoke execute on function public.tope_de_fotos_por_publicacion() from public, anon, authenticated;
create trigger publicacion_fotos_tope
  before insert on public.publicacion_fotos
  for each row execute function public.tope_de_fotos_por_publicacion();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('comunidades', 'comunidades', false, 2097152, array['image/jpeg', 'image/webp'])
  on conflict (id) do nothing;

-- Se sube solo a una publicación propia del perfil de esa comunidad.
create policy comunidades_archivo_subir on storage.objects for insert to authenticated with check (
  bucket_id = 'comunidades'
  and public.es_mi_publicacion_de_perfil(((storage.foldername(name))[2])::uuid, ((storage.foldername(name))[1])::uuid)
);
-- Se baja solo si la fila de la foto se ve (las reglas de arriba deciden).
create policy comunidades_archivo_ver on storage.objects for select to authenticated using (
  bucket_id = 'comunidades'
  and exists (select 1 from public.publicacion_fotos f where f.ruta = name)
);
create policy comunidades_archivo_quitar on storage.objects for delete to authenticated using (
  bucket_id = 'comunidades'
  and exists (select 1 from public.publicacion_fotos f where f.ruta = name and f.autor_id = (select auth.uid()))
);

-- ===== me gusta =======================================================
create table public.me_gusta (
  publicacion_id uuid not null references public.publicaciones (id) on delete cascade,
  perfil_id      uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  creado         timestamptz not null default now(),
  primary key (publicacion_id, perfil_id)
);
comment on table public.me_gusta is 'Un "me gusta" por persona y publicación. Cada quien ve solo los suyos; el total vive en publicaciones.me_gusta.';
create index me_gusta_perfil_idx on public.me_gusta (perfil_id, creado desc);

alter table public.me_gusta enable row level security;
revoke all on public.me_gusta from anon, authenticated;
grant select (publicacion_id, perfil_id, creado) on public.me_gusta to authenticated;
grant insert (publicacion_id) on public.me_gusta to authenticated;
grant delete on public.me_gusta to authenticated;

create policy me_gusta_ver on public.me_gusta for select to authenticated
  using (perfil_id = (select auth.uid()));
-- Solo a lo que se ve (la subconsulta respeta las reglas de publicaciones) y solo 18+.
create policy me_gusta_dar on public.me_gusta for insert to authenticated with check (
  perfil_id = (select auth.uid())
  and public.es_adulto((select auth.uid()))
  and exists (select 1 from public.publicaciones p where p.id = publicacion_id)
);
create policy me_gusta_quitar on public.me_gusta for delete to authenticated
  using (perfil_id = (select auth.uid()));

create or replace function public.contar_me_gusta() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.publicaciones set me_gusta = me_gusta + 1 where id = new.publicacion_id;
    return new;
  end if;
  update public.publicaciones set me_gusta = greatest(me_gusta - 1, 0) where id = old.publicacion_id;
  return old;
end $$;
revoke execute on function public.contar_me_gusta() from public, anon, authenticated;
create trigger me_gusta_contar
  after insert or delete on public.me_gusta
  for each row execute function public.contar_me_gusta();

-- ===== seguidores =====================================================
create table public.seguidores (
  comunidad_id uuid not null references public.comunidades (id) on delete cascade,
  perfil_id    uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  desde        timestamptz not null default now(),
  primary key (comunidad_id, perfil_id)
);
comment on table public.seguidores is 'Quién sigue a qué comunidad abierta. Cada quien ve solo lo suyo; el total sale de numeros_de_comunidad().';
create index seguidores_perfil_idx on public.seguidores (perfil_id);

alter table public.seguidores enable row level security;
revoke all on public.seguidores from anon, authenticated;
grant select (comunidad_id, perfil_id, desde) on public.seguidores to authenticated;
grant insert (comunidad_id) on public.seguidores to authenticated;
grant delete on public.seguidores to authenticated;

create policy seguidores_ver on public.seguidores for select to authenticated
  using (perfil_id = (select auth.uid()));
create policy seguidores_seguir on public.seguidores for insert to authenticated with check (
  perfil_id = (select auth.uid())
  and public.es_adulto((select auth.uid()))
  and exists (select 1 from public.comunidades c where c.id = comunidad_id and c.tipo = 'abierta')
);
create policy seguidores_dejar on public.seguidores for delete to authenticated
  using (perfil_id = (select auth.uid()));

-- ===== los números de la comunidad ====================================
-- Encuentros: ganas de la comunidad que se armaron (llegaron a su mínimo),
-- no se cancelaron, pasaron la revisión y ya empezaron.
create or replace function public.numeros_de_comunidad(p_comunidad uuid)
  returns table (seguidores int, miembros int, encuentros int, publicaciones int)
  language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from public.seguidores s where s.comunidad_id = p_comunidad)::int,
    (select count(*) from public.miembros m where m.comunidad_id = p_comunidad)::int,
    (select count(*) from public.eventos e
      where e.comunidad_id = p_comunidad and not e.cancelado
        and e.revision in ('no_requiere', 'aprobada') and e.inicia_en <= now()
        and public.cupos_ocupados(e.id) >= public.minimo_efectivo(e.id))::int,
    (select count(*) from public.publicaciones p
      where p.comunidad_id = p_comunidad and p.alcance = 'perfil' and not p.oculta)::int
  where (select auth.uid()) is not null;
$$;
revoke execute on function public.numeros_de_comunidad(uuid) from public, anon;
grant execute on function public.numeros_de_comunidad(uuid) to authenticated;

-- ===== la persona: frase y fotos ======================================
alter table public.perfiles add column frase text
  check (frase is null or char_length(btrim(frase)) between 1 and 140);
comment on column public.perfiles.frase is 'Una frase de quién es (tipo Tinder). Opcional, 1 a 140 letras.';
grant insert (frase), update (frase) on public.perfiles to authenticated;

create table public.perfil_fotos (
  id        uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  ruta      text not null unique,
  orden     smallint not null default 0 check (orden between 0 and 5),
  creado    timestamptz not null default now(),
  constraint perfil_fotos_ruta_propia check (ruta ~ ('^' || perfil_id::text || '/[A-Za-z0-9_-]{1,64}\.(jpg|webp)$'))
);
comment on table public.perfil_fotos is 'Fotos del perfil (hasta 6), en el bucket privado perfiles: <perfil>/<nombre>.jpg|webp.';
create index perfil_fotos_perfil_idx on public.perfil_fotos (perfil_id, orden);

alter table public.perfil_fotos enable row level security;
revoke all on public.perfil_fotos from anon, authenticated;
grant select (id, perfil_id, ruta, orden, creado) on public.perfil_fotos to authenticated;
grant insert (ruta, orden) on public.perfil_fotos to authenticated;
grant update (orden) on public.perfil_fotos to authenticated;
grant delete on public.perfil_fotos to authenticated;

create policy perfil_fotos_ver on public.perfil_fotos for select to authenticated
  using (public.puede_ver_salidas(perfil_id));
create policy perfil_fotos_subir on public.perfil_fotos for insert to authenticated
  with check (perfil_id = (select auth.uid()));
create policy perfil_fotos_ordenar on public.perfil_fotos for update to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));
create policy perfil_fotos_quitar on public.perfil_fotos for delete to authenticated
  using (perfil_id = (select auth.uid()));

-- Hasta 6 fotos por persona.
create or replace function public.tope_de_fotos_de_perfil() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.perfil_fotos where perfil_id = new.perfil_id) >= 6 then
    raise exception 'Tu perfil lleva hasta 6 fotos. Quitá una para subir otra.';
  end if;
  return new;
end $$;
revoke execute on function public.tope_de_fotos_de_perfil() from public, anon, authenticated;
create trigger perfil_fotos_tope
  before insert on public.perfil_fotos
  for each row execute function public.tope_de_fotos_de_perfil();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('perfiles', 'perfiles', false, 2097152, array['image/jpeg', 'image/webp'])
  on conflict (id) do nothing;

create policy perfiles_archivo_subir on storage.objects for insert to authenticated with check (
  bucket_id = 'perfiles'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy perfiles_archivo_ver on storage.objects for select to authenticated using (
  bucket_id = 'perfiles'
  and exists (select 1 from public.perfil_fotos f where f.ruta = name)
);
create policy perfiles_archivo_quitar on storage.objects for delete to authenticated using (
  bucket_id = 'perfiles'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- ===== "Para vos": lo primero que se ve al abrir DORA =================
-- Decisión de Adrián (5 dic): como TikTok, DORA abre en el "Para vos",
-- con o sin cuenta; la cuenta se pide al querer hacer algo.
-- Muestra solo publicaciones del perfil de comunidades ABIERTAS (nunca de
-- una institución), sin ocultar, sin quién las escribió. Con sesión, lo de
-- las comunidades que seguís o donde estás sube (como si fuera 2 días más
-- nuevo) y trae si ya le diste me gusta o ya la seguís.
create or replace function public.para_vos(p_limite integer default 20, p_antes timestamptz default null)
returns table (
  id uuid, comunidad_id uuid, slug text, comunidad text, color text, area text,
  texto text, me_gusta integer, creada timestamptz, fotos text[], mio_me_gusta boolean, la_sigo boolean
)
  language sql stable security definer set search_path = '' as $$
  with yo as (select (select auth.uid()) as id),
  cercanas as (
    select s.comunidad_id from public.seguidores s, yo where s.perfil_id = yo.id
    union
    select m.comunidad_id from public.miembros m, yo where m.perfil_id = yo.id
  )
  select p.id, c.id, c.slug, c.nombre, c.color, c.area, p.texto, p.me_gusta, p.creada,
         coalesce((select array_agg(f.ruta order by f.orden, f.creado) from public.publicacion_fotos f where f.publicacion_id = p.id), '{}'),
         exists (select 1 from public.me_gusta g, yo where g.publicacion_id = p.id and g.perfil_id = yo.id),
         exists (select 1 from public.seguidores s, yo where s.comunidad_id = c.id and s.perfil_id = yo.id)
  from public.publicaciones p
  join public.comunidades c on c.id = p.comunidad_id and c.tipo = 'abierta'
  where p.alcance = 'perfil' and not p.oculta
    and (p_antes is null or p.creada < p_antes)
    and ((select id from yo) is null or public.es_adulto((select id from yo)) or p.autor_id = (select id from yo))
  order by p.creada + case when p.comunidad_id in (select comunidad_id from cercanas) then interval '2 days' else interval '0' end desc
  limit least(greatest(coalesce(p_limite, 20), 1), 50);
$$;
revoke execute on function public.para_vos(integer, timestamptz) from public;
grant execute on function public.para_vos(integer, timestamptz) to anon, authenticated;

-- Las fotos de "Para vos" se pueden bajar sin cuenta (con enlace firmado).
create or replace function public.foto_en_para_vos(p_ruta text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.publicacion_fotos f
    join public.publicaciones p on p.id = f.publicacion_id and p.alcance = 'perfil' and not p.oculta
    join public.comunidades c on c.id = p.comunidad_id and c.tipo = 'abierta'
    where f.ruta = p_ruta
  )
$$;
revoke execute on function public.foto_en_para_vos(text) from public;
grant execute on function public.foto_en_para_vos(text) to anon, authenticated;

create policy comunidades_archivo_para_vos on storage.objects for select to anon using (
  bucket_id = 'comunidades' and public.foto_en_para_vos(name)
);
