-- =====================================================================
-- DORA · modelo inicial de datos
-- ---------------------------------------------------------------------
-- Cada tabla tiene Row Level Security (RLS): la base misma decide quién
-- puede leer o escribir cada fila. Aunque alguien salte la app y llame a
-- la API directo, estas reglas siguen mandando.
--
-- Reglas de DORA que viven aquí (y también en web/src/dominio):
--   · Solo mayores de 18 (perfiles.confirmo_mayoria_en es obligatorio).
--   · Cada persona solo crea, edita o borra lo suyo.
--   · Una comunidad abierta nace con 5 miembros (vista comunidades_resumen).
--   · Solo un admin verifica instituciones (sello Oficial).
--   · Eventos para estudiantes: solo los publica quien gestiona una
--     institución verificada.
--   · El enlace de un evento virtual solo lo ven quien organiza y los
--     inscritos, y solo cuando el evento ya llegó a su mínimo.
--   · Los reportes los ve solo un admin.
-- =====================================================================

-- ===== utilidades =====================================================
create or replace function public.nace() returns integer
  language sql immutable as $$ select 5 $$;
comment on function public.nace() is 'Miembros con los que nace una comunidad abierta (igual a NACE en web/src/dominio/catalogos.ts).';

-- ===== perfiles =======================================================
create table public.perfiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  nombre               text not null check (char_length(nombre) between 2 and 40),
  rol                  text not null check (rol in ('Docente','Estudiante universitario','Profesional','Artista o creador','Coordinación o dirección','Familia','Otro')),
  area                 text not null,
  institucion_id       uuid,
  confirmo_mayoria_en  timestamptz not null,
  creado               timestamptz not null default now()
);
comment on column public.perfiles.confirmo_mayoria_en is 'Cuándo la persona confirmó tener 18 años o más. Sin esto no hay perfil.';

-- ===== administración =================================================
create table public.admins (
  perfil_id uuid primary key references public.perfiles (id) on delete cascade
);
comment on table public.admins is 'Quiénes pueden verificar instituciones y ver reportes. Se agrega a mano desde el panel de Supabase.';

-- ===== comunidades ====================================================
create table public.comunidades (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  nombre        text not null check (char_length(nombre) between 3 and 80),
  tipo          text not null check (tipo in ('institucion','abierta')),
  subtipo       text check (subtipo is null or subtipo in ('Colegio','Escuela pública','Instituto','Universidad','Academia','Otra')),
  area          text,
  descripcion   text check (descripcion is null or char_length(descripcion) <= 600),
  color         text check (color is null or color ~ '^#[0-9A-Fa-f]{6}$'),
  departamento  text,
  verificada    boolean not null default false,
  creada_por    uuid default auth.uid() references public.perfiles (id) on delete set null,
  creada        timestamptz not null default now()
);
create index comunidades_tipo_idx on public.comunidades (tipo);

alter table public.perfiles
  add constraint perfiles_institucion_fk foreign key (institucion_id) references public.comunidades (id) on delete set null;

create table public.miembros (
  comunidad_id uuid not null references public.comunidades (id) on delete cascade,
  perfil_id    uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  unido        timestamptz not null default now(),
  primary key (comunidad_id, perfil_id)
);
create index miembros_perfil_idx on public.miembros (perfil_id);

create table public.gestores (
  comunidad_id uuid not null references public.comunidades (id) on delete cascade,
  perfil_id    uuid not null references public.perfiles (id) on delete cascade,
  primary key (comunidad_id, perfil_id)
);
comment on table public.gestores is 'Personas que hablan por una institución verificada (se agregan al aprobar su verificación).';

create table public.verificaciones (
  id              uuid primary key default gen_random_uuid(),
  comunidad_id    uuid not null references public.comunidades (id) on delete cascade,
  solicitante_id  uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  cargo           text not null check (char_length(cargo) between 2 and 80),
  contacto        text not null check (char_length(contacto) between 5 and 120),
  estado          text not null default 'pendiente' check (estado in ('pendiente','aprobada','rechazada')),
  creada          timestamptz not null default now()
);

-- ===== eventos ========================================================
create table public.eventos (
  id              uuid primary key default gen_random_uuid(),
  comunidad_id    uuid references public.comunidades (id) on delete set null,
  organizador_id  uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  titulo          text not null check (char_length(titulo) between 3 and 120),
  descripcion     text check (descripcion is null or char_length(descripcion) <= 2000),
  area            text,
  modalidad       text not null check (modalidad in ('presencial','virtual')),
  lugar           text check (lugar is null or char_length(lugar) <= 200),
  publico         text not null default 'todos' check (publico in ('todos','docentes','universitarios','familias','estudiantes')),
  edad_minima     integer not null default 0 check (edad_minima in (0, 6, 12, 15, 18)),
  inicia_en       timestamptz not null,
  duracion_min    integer not null default 60 check (duracion_min between 15 and 1440),
  cierra_en       timestamptz not null,
  minimo          integer not null check (minimo between 1 and 1000),
  maximo          integer check (maximo is null or maximo >= minimo),
  cancelado       boolean not null default false,
  creado          timestamptz not null default now(),
  constraint eventos_cierre_antes_de_iniciar check (cierra_en <= inicia_en),
  constraint eventos_estudiantes_con_institucion check (publico <> 'estudiantes' or comunidad_id is not null)
);
create index eventos_inicia_idx on public.eventos (inicia_en);
create index eventos_comunidad_idx on public.eventos (comunidad_id);

create table public.eventos_enlaces (
  evento_id uuid primary key references public.eventos (id) on delete cascade,
  url       text not null check (url ~ '^https://' and char_length(url) <= 500)
);
comment on table public.eventos_enlaces is 'Enlace de la reunión virtual, separado para que solo lo vean quienes deben.';

create table public.inscripciones (
  evento_id  uuid not null references public.eventos (id) on delete cascade,
  perfil_id  uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  cupos      integer not null default 1 check (cupos between 1 and 10),
  creada     timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
create index inscripciones_perfil_idx on public.inscripciones (perfil_id);

-- ===== publicaciones y pedidos ========================================
create table public.publicaciones (
  id            uuid primary key default gen_random_uuid(),
  autor_id      uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  comunidad_id  uuid references public.comunidades (id) on delete cascade,
  tipo          text not null default 'publicacion' check (tipo in ('publicacion','material','proyecto','plantilla')),
  titulo        text check (titulo is null or char_length(titulo) <= 140),
  texto         text not null check (char_length(texto) between 1 and 5000),
  enlace        text check (enlace is null or (enlace ~ '^https://' and char_length(enlace) <= 500)),
  imagen_ruta   text,
  alcance       text not null default 'publico' check (alcance in ('publico','comunidad')),
  creada        timestamptz not null default now(),
  constraint publicaciones_alcance_con_comunidad check (alcance = 'publico' or comunidad_id is not null)
);
create index publicaciones_creada_idx on public.publicaciones (creada desc);
create index publicaciones_comunidad_idx on public.publicaciones (comunidad_id);

create table public.pedidos (
  id         uuid primary key default gen_random_uuid(),
  autor_id   uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  area       text,
  titulo     text not null check (char_length(titulo) between 3 and 140),
  detalle    text check (detalle is null or char_length(detalle) <= 1000),
  ensena_id  uuid references public.perfiles (id) on delete set null,
  evento_id  uuid references public.eventos (id) on delete set null,
  creado     timestamptz not null default now()
);

create table public.votos_pedido (
  pedido_id  uuid not null references public.pedidos (id) on delete cascade,
  perfil_id  uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  primary key (pedido_id, perfil_id)
);

create table public.reportes (
  id           uuid primary key default gen_random_uuid(),
  autor_id     uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  objeto_tipo  text not null check (objeto_tipo in ('publicacion','evento','comunidad','perfil','pedido')),
  objeto_id    uuid not null,
  motivo       text not null check (char_length(motivo) between 3 and 500),
  resuelto     boolean not null default false,
  creado       timestamptz not null default now()
);

-- ===== funciones de permiso (leen sin RLS, pero solo devuelven sí/no) =====
create or replace function public.es_admin() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where perfil_id = auth.uid())
$$;

create or replace function public.es_miembro(p_comunidad uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros where comunidad_id = p_comunidad and perfil_id = auth.uid())
      or exists (select 1 from public.perfiles where id = auth.uid() and institucion_id = p_comunidad)
$$;

create or replace function public.es_gestor_verificado(p_comunidad uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.gestores g join public.comunidades c on c.id = g.comunidad_id
    where g.comunidad_id = p_comunidad and g.perfil_id = auth.uid() and c.verificada and c.tipo = 'institucion'
  )
$$;

create or replace function public.cupos_ocupados(p_evento uuid) returns integer
  language sql stable security definer set search_path = '' as $$
  select coalesce(sum(cupos), 0)::integer from public.inscripciones where evento_id = p_evento
$$;

create or replace function public.es_organizador(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.eventos where id = p_evento and organizador_id = auth.uid())
$$;

create or replace function public.puede_ver_enlace(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.es_organizador(p_evento)
      or exists (
        select 1 from public.eventos e
        join public.inscripciones i on i.evento_id = e.id and i.perfil_id = auth.uid()
        where e.id = p_evento and not e.cancelado and public.cupos_ocupados(e.id) >= e.minimo
      )
$$;

-- ===== reglas que no caben en una política: disparadores =============
create or replace function public.validar_inscripcion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  ocupados integer;
begin
  select * into ev from public.eventos where id = new.evento_id for update;
  if not found then raise exception 'El evento no existe.'; end if;
  if ev.cancelado then raise exception 'El evento fue cancelado.'; end if;
  if now() > ev.cierra_en then raise exception 'La inscripción ya cerró.'; end if;
  select coalesce(sum(cupos), 0) into ocupados from public.inscripciones
    where evento_id = new.evento_id and perfil_id <> new.perfil_id;
  if ev.maximo is not null and ocupados + new.cupos > ev.maximo then
    raise exception 'Ya no hay cupos suficientes.';
  end if;
  return new;
end $$;

create trigger inscripciones_validar
  before insert or update on public.inscripciones
  for each row execute function public.validar_inscripcion();

-- ===== acciones de admin ==============================================
create or replace function public.aprobar_verificacion(p_verificacion uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare v public.verificaciones%rowtype;
begin
  if not public.es_admin() then raise exception 'Solo un admin puede verificar.'; end if;
  select * into v from public.verificaciones where id = p_verificacion and estado = 'pendiente';
  if not found then raise exception 'Esa solicitud no está pendiente.'; end if;
  update public.comunidades set verificada = true where id = v.comunidad_id and tipo = 'institucion';
  if not found then raise exception 'Solo se verifican instituciones.'; end if;
  insert into public.gestores (comunidad_id, perfil_id) values (v.comunidad_id, v.solicitante_id) on conflict do nothing;
  update public.verificaciones set estado = 'aprobada' where id = v.id;
end $$;

create or replace function public.rechazar_verificacion(p_verificacion uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin puede verificar.'; end if;
  update public.verificaciones set estado = 'rechazada' where id = p_verificacion and estado = 'pendiente';
  if not found then raise exception 'Esa solicitud no está pendiente.'; end if;
end $$;

-- ===== vistas con los números calculados ==============================
create view public.comunidades_resumen with (security_invoker = true) as
  select c.*,
         (select count(*) from public.miembros m where m.comunidad_id = c.id)::integer as miembros,
         (c.tipo = 'institucion' or (select count(*) from public.miembros m where m.comunidad_id = c.id) >= public.nace()) as nacio
  from public.comunidades c;

create view public.eventos_resumen with (security_invoker = true) as
  select e.*, public.cupos_ocupados(e.id) as inscritos
  from public.eventos e;

-- ===== permisos por columna ===========================================
-- Supabase da todo a anon y authenticated por defecto. Aquí se recorta:
-- anon (sin sesión) no toca nada; authenticated solo las columnas que debe.
revoke all on all tables in schema public from anon;

revoke all on public.perfiles, public.admins, public.comunidades, public.miembros, public.gestores,
              public.verificaciones, public.eventos, public.eventos_enlaces, public.inscripciones,
              public.publicaciones, public.pedidos, public.votos_pedido, public.reportes
  from authenticated;

grant select on public.perfiles, public.comunidades, public.miembros, public.gestores, public.eventos,
                public.eventos_enlaces, public.inscripciones, public.publicaciones, public.pedidos,
                public.votos_pedido, public.verificaciones, public.reportes,
                public.comunidades_resumen, public.eventos_resumen
  to authenticated;

grant insert (id, nombre, rol, area, institucion_id, confirmo_mayoria_en) on public.perfiles to authenticated;
grant update (nombre, rol, area, institucion_id) on public.perfiles to authenticated;

grant insert (slug, nombre, tipo, subtipo, area, descripcion, color, departamento) on public.comunidades to authenticated;
grant update (nombre, area, descripcion, color, departamento) on public.comunidades to authenticated;

grant insert (comunidad_id), delete on public.miembros to authenticated;
grant insert (comunidad_id, cargo, contacto) on public.verificaciones to authenticated;

grant insert (comunidad_id, titulo, descripcion, area, modalidad, lugar, publico, edad_minima, inicia_en, duracion_min, cierra_en, minimo, maximo)
  on public.eventos to authenticated;
grant update (titulo, descripcion, lugar, inicia_en, duracion_min, cierra_en, maximo, cancelado) on public.eventos to authenticated;
grant insert (evento_id, url), update (url), delete on public.eventos_enlaces to authenticated;
grant insert (evento_id, cupos), update (cupos), delete on public.inscripciones to authenticated;

grant insert (comunidad_id, tipo, titulo, texto, enlace, imagen_ruta, alcance), update (titulo, texto, enlace), delete
  on public.publicaciones to authenticated;
grant insert (area, titulo, detalle), update (titulo, detalle), delete on public.pedidos to authenticated;
grant insert (pedido_id), delete on public.votos_pedido to authenticated;
grant insert (objeto_tipo, objeto_id, motivo) on public.reportes to authenticated;

-- ===== RLS: quién ve y toca cada fila =================================
alter table public.perfiles        enable row level security;
alter table public.admins          enable row level security;
alter table public.comunidades     enable row level security;
alter table public.miembros        enable row level security;
alter table public.gestores        enable row level security;
alter table public.verificaciones  enable row level security;
alter table public.eventos         enable row level security;
alter table public.eventos_enlaces enable row level security;
alter table public.inscripciones   enable row level security;
alter table public.publicaciones   enable row level security;
alter table public.pedidos         enable row level security;
alter table public.votos_pedido    enable row level security;
alter table public.reportes        enable row level security;

-- perfiles: todos los ven; cada quien crea y edita solo el suyo
create policy perfiles_ver     on public.perfiles for select to authenticated using (true);
create policy perfiles_crear   on public.perfiles for insert to authenticated with check (id = (select auth.uid()));
create policy perfiles_editar  on public.perfiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- comunidades: todos las ven; cualquiera crea (sin sello); edita quien la creó
create policy comunidades_ver    on public.comunidades for select to authenticated using (true);
create policy comunidades_crear  on public.comunidades for insert to authenticated with check (creada_por = (select auth.uid()));
create policy comunidades_editar on public.comunidades for update to authenticated
  using (creada_por = (select auth.uid()) or public.es_gestor_verificado(id))
  with check (creada_por = (select auth.uid()) or public.es_gestor_verificado(id));

-- miembros: todos ven quién está; cada quien se une o sale por sí mismo
create policy miembros_ver   on public.miembros for select to authenticated using (true);
create policy miembros_unir  on public.miembros for insert to authenticated with check (perfil_id = (select auth.uid()));
create policy miembros_salir on public.miembros for delete to authenticated using (perfil_id = (select auth.uid()));

create policy gestores_ver on public.gestores for select to authenticated using (true);

-- verificaciones: cada quien pide y ve las suyas; el admin ve todas
create policy verificaciones_pedir on public.verificaciones for insert to authenticated with check (solicitante_id = (select auth.uid()));
create policy verificaciones_ver   on public.verificaciones for select to authenticated using (solicitante_id = (select auth.uid()) or public.es_admin());

-- eventos: todos los ven; organiza quien es miembro; estudiantes solo vía institución verificada
create policy eventos_ver    on public.eventos for select to authenticated using (true);
create policy eventos_crear  on public.eventos for insert to authenticated with check (
  organizador_id = (select auth.uid())
  and (comunidad_id is null or public.es_miembro(comunidad_id))
  and (publico <> 'estudiantes' or public.es_gestor_verificado(comunidad_id))
);
create policy eventos_editar on public.eventos for update to authenticated
  using (organizador_id = (select auth.uid())) with check (organizador_id = (select auth.uid()));

-- enlaces: solo organizador e inscritos de un evento que ya despegó
create policy enlaces_ver     on public.eventos_enlaces for select to authenticated using (public.puede_ver_enlace(evento_id));
create policy enlaces_crear   on public.eventos_enlaces for insert to authenticated with check (public.es_organizador(evento_id));
create policy enlaces_editar  on public.eventos_enlaces for update to authenticated using (public.es_organizador(evento_id)) with check (public.es_organizador(evento_id));
create policy enlaces_borrar  on public.eventos_enlaces for delete to authenticated using (public.es_organizador(evento_id));

-- inscripciones: todos ven cuántos van; cada quien se inscribe o sale por sí mismo
create policy inscripciones_ver    on public.inscripciones for select to authenticated using (true);
create policy inscripciones_crear  on public.inscripciones for insert to authenticated with check (perfil_id = (select auth.uid()));
create policy inscripciones_editar on public.inscripciones for update to authenticated using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));
create policy inscripciones_salir  on public.inscripciones for delete to authenticated using (perfil_id = (select auth.uid()));

-- publicaciones: lo público lo ve todo DORA; lo de comunidad, sus miembros
create policy publicaciones_ver on public.publicaciones for select to authenticated using (
  alcance = 'publico' or autor_id = (select auth.uid()) or public.es_miembro(comunidad_id)
);
create policy publicaciones_crear on public.publicaciones for insert to authenticated with check (
  autor_id = (select auth.uid()) and (comunidad_id is null or public.es_miembro(comunidad_id))
);
create policy publicaciones_editar on public.publicaciones for update to authenticated
  using (autor_id = (select auth.uid())) with check (autor_id = (select auth.uid()));
create policy publicaciones_borrar on public.publicaciones for delete to authenticated using (autor_id = (select auth.uid()));

-- pedidos y votos
create policy pedidos_ver    on public.pedidos for select to authenticated using (true);
create policy pedidos_crear  on public.pedidos for insert to authenticated with check (autor_id = (select auth.uid()));
create policy pedidos_editar on public.pedidos for update to authenticated using (autor_id = (select auth.uid())) with check (autor_id = (select auth.uid()));
create policy pedidos_borrar on public.pedidos for delete to authenticated using (autor_id = (select auth.uid()));
create policy votos_ver   on public.votos_pedido for select to authenticated using (true);
create policy votos_dar   on public.votos_pedido for insert to authenticated with check (perfil_id = (select auth.uid()));
create policy votos_quitar on public.votos_pedido for delete to authenticated using (perfil_id = (select auth.uid()));

-- reportes: cualquiera reporta; solo el admin los ve
create policy reportes_crear on public.reportes for insert to authenticated with check (autor_id = (select auth.uid()));
create policy reportes_ver   on public.reportes for select to authenticated using (public.es_admin());

-- admins: nadie los toca desde la app (sin políticas = cerrado)

-- funciones de admin: solo con sesión (y adentro revisan es_admin)
revoke execute on function public.aprobar_verificacion(uuid), public.rechazar_verificacion(uuid) from public, anon;
grant execute on function public.aprobar_verificacion(uuid), public.rechazar_verificacion(uuid) to authenticated;
