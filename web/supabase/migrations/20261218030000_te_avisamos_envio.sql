-- =====================================================================
-- "Te avisamos" · base del envío (18 dic 2026, ítem s24-3): qué avisos
-- faltan por mandar al teléfono y quién los puede leer.
--
--   · El servidor usa la llave pública de Supabase, así que cualquiera
--     podría llamar estas funciones desde su navegador. Por eso piden un
--     secreto que sale de la clave privada VAPID. La base guarda solo su
--     huella (sha256): con ella no se puede reconstruir el secreto.
--   · Con un secreto malo, o sin huella guardada, no devuelven ni cambian
--     nada, y tampoco dan error.
--   · Cada aviso se toma una sola vez (envios_aviso), aunque dos llamadas
--     lleguen juntas. Uno tomado que no se pudo mandar no se repite.
--   · Salen se_armo, seguis_yendo y faltan_2 de las últimas 12 h, sin leer,
--     de encuentros que siguen en pie, a quien sigue apuntada u organiza
--     y dio el permiso en su teléfono. Nunca nombres.
--   · Cuántos por día, a qué hora y qué recibe un estudiante lo decide la
--     app (quePushSeEnvia, web/src/dominio/te-avisamos.ts).
--
-- Solo agrega dos tablas y cinco funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.llave_de_envio (
  id     integer primary key default 1 check (id = 1),
  huella text not null check (huella ~ '^[0-9a-f]{64}$'),
  creado timestamptz not null default now()
);
comment on table public.llave_de_envio is 'Te avisamos: la huella (sha256) del secreto con que el servidor pide los avisos por mandar. Una sola fila. Nadie la lee desde la app.';
alter table public.llave_de_envio enable row level security;
revoke all on public.llave_de_envio from public, anon, authenticated;

create table public.envios_aviso (
  aviso_id  uuid primary key references public.avisos (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  estado    text not null default 'tomado' check (estado in ('tomado','enviado','no_sale','fallo')),
  creado    timestamptz not null default now()
);
comment on table public.envios_aviso is 'Te avisamos: qué pasó con cada aviso que se tomó para mandar al teléfono. Nadie la lee desde la app.';
create index envios_aviso_perfil_idx on public.envios_aviso (perfil_id, creado);
alter table public.envios_aviso enable row level security;
revoke all on public.envios_aviso from public, anon, authenticated;

-- ===== La huella: solo un admin la guarda =============================
create or replace function public.guardar_huella_de_envio(p_huella text) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin puede guardar la clave de los avisos.'; end if;
  if p_huella is null or p_huella !~ '^[0-9a-f]{64}$' then raise exception 'Esa huella no tiene el formato correcto.'; end if;
  insert into public.llave_de_envio (id, huella) values (1, p_huella)
    on conflict (id) do update set huella = excluded.huella, creado = now();
end $$;
revoke execute on function public.guardar_huella_de_envio(text) from public, anon;
grant execute on function public.guardar_huella_de_envio(text) to authenticated;

-- ¿Es el secreto del servidor? Solo la usan las tres funciones de abajo.
create or replace function public.es_secreto_de_envio(p_secreto text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.llave_de_envio
    where huella = encode(sha256(convert_to(p_secreto, 'UTF8')), 'hex')
  )
$$;
revoke execute on function public.es_secreto_de_envio(text) from public, anon, authenticated;

-- ===== Tomar los avisos que faltan por mandar =========================
create or replace function public.tomar_avisos_para_telefono(p_secreto text, p_limite integer default 50)
  returns table (
    aviso_id uuid, perfil_id uuid, tipo text, evento_id uuid, titulo text, inicia_en timestamptz,
    es_estudiante boolean, es_de_su_institucion boolean, enviados_hoy integer, suscripciones jsonb
  )
  language sql volatile security definer set search_path = '' as $$
  with por_mandar as (
    select a.id, a.perfil_id
    from public.avisos a
    join public.eventos e on e.id = a.evento_id
    where public.es_secreto_de_envio(p_secreto)
      and a.tipo in ('se_armo', 'seguis_yendo', 'faltan_2')
      and a.creado > now() - interval '12 hours'
      and a.leido_en is null
      and not e.cancelado
      and e.revision in ('no_requiere', 'aprobada')
      and e.inicia_en > now()
      and (e.organizador_id = a.perfil_id
        or exists (select 1 from public.inscripciones i where i.evento_id = e.id and i.perfil_id = a.perfil_id))
      and exists (select 1 from public.suscripciones_aviso s where s.perfil_id = a.perfil_id)
      and not exists (select 1 from public.envios_aviso v where v.aviso_id = a.id)
    order by a.creado, a.id
    limit least(greatest(coalesce(p_limite, 50), 0), 100)
  ), tomados as (
    insert into public.envios_aviso (aviso_id, perfil_id)
      select id, perfil_id from por_mandar
      on conflict (aviso_id) do nothing
      returning envios_aviso.aviso_id
  )
  select a.id, a.perfil_id, a.tipo, e.id, e.titulo, e.inicia_en,
    p.confirmo_mayoria_en is null,
    coalesce(c.tipo = 'institucion' and c.verificada and (
      p.institucion_id = c.id
      or exists (select 1 from public.miembros m where m.comunidad_id = c.id and m.perfil_id = p.id)), false),
    (select count(*)::integer from public.envios_aviso v
      where v.perfil_id = p.id and v.estado = 'enviado'
        and (v.creado at time zone 'America/Guatemala')::date = (now() at time zone 'America/Guatemala')::date),
    (select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth) order by s.creado_en)
      from public.suscripciones_aviso s where s.perfil_id = p.id)
  from tomados t
  join public.avisos a on a.id = t.aviso_id
  join public.eventos e on e.id = a.evento_id
  join public.perfiles p on p.id = a.perfil_id
  left join public.comunidades c on c.id = e.comunidad_id
  order by a.creado, a.id
$$;
comment on function public.tomar_avisos_para_telefono(text, integer) is 'Te avisamos: los avisos que faltan por mandar al teléfono, cada uno una sola vez. Pide el secreto del servidor; sin él no devuelve nada. Nunca nombres.';
revoke execute on function public.tomar_avisos_para_telefono(text, integer) from public;
grant execute on function public.tomar_avisos_para_telefono(text, integer) to anon, authenticated;

-- ===== Anotar qué pasó con cada uno ===================================
create or replace function public.marcar_envio(p_secreto text, p_aviso uuid, p_estado text) returns void
  language sql volatile security definer set search_path = '' as $$
  update public.envios_aviso set estado = p_estado
   where aviso_id = p_aviso and estado = 'tomado'
     and p_estado in ('enviado', 'no_sale', 'fallo')
     and public.es_secreto_de_envio(p_secreto)
$$;
revoke execute on function public.marcar_envio(text, uuid, text) from public;
grant execute on function public.marcar_envio(text, uuid, text) to anon, authenticated;

-- Un teléfono que ya no existe (el servicio de avisos responde 404 o 410).
create or replace function public.quitar_suscripcion_vencida(p_secreto text, p_endpoint text) returns void
  language sql volatile security definer set search_path = '' as $$
  delete from public.suscripciones_aviso
   where endpoint = p_endpoint and public.es_secreto_de_envio(p_secreto)
$$;
revoke execute on function public.quitar_suscripcion_vencida(text, text) from public;
grant execute on function public.quitar_suscripcion_vencida(text, text) to anon, authenticated;
