-- =====================================================================
-- ¿QUÉ DÍA LES QUEDA? (1/3) · la base de la votación (22 dic 2026, ítem s63-1).
--
-- La votación va ANTES de las ganas y en tablas propias. Votar no es
-- apuntarse: al cerrar, quien la propuso arma unas ganas normales con el
-- día ganador (s63-3). Así 'se armó', los mínimos según riesgo, el lugar del
-- catálogo y la revisión no cambian: nada que cuente inscripciones se entera.
--
--   · votaciones_dia: comunidad, quién propuso, título, cuándo cierra y las
--     ganas que se armaron (evento_id, vacío hasta que se arma, una sola vez).
--   · votaciones_opciones: 2 o 3 horarios por votación.
--   · votaciones_votos: quién marcó qué. NADIE la lee desde la app: hacia
--     afuera solo salen conteos (dias_de).
--   · proponer_dias(): 18+, miembro de una comunidad abierta que ya nació,
--     2 o 3 horarios distintos, el primero a 72 h o más, hasta 2 abiertas por
--     persona. Cierra lo que pase antes: 3 días o 48 h antes del primer
--     horario. Quien propone queda votando todos. El título pasa por
--     texto_publicable (sin números ni chats).
--   · votar_dias(): miembro 18+, mientras esté abierta; reemplaza lo suyo
--     (vacío = quitar).
--   · dias_de(): por votación, sus horarios con cuántas personas (nunca
--     quiénes), cuáles marqué yo y si votó alguien además de quien propuso.
--   · Ganador y estado se calculan al leer (web/src/dominio/que-dia.ts).
--   · Si una cuenta se borra, se van sus votos y sus votaciones (cascada).
--
-- Solo agrega tablas y funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.votaciones_dia (
  id           uuid primary key default gen_random_uuid(),
  comunidad_id uuid not null references public.comunidades (id) on delete cascade,
  propuso_id   uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  titulo       text not null check (char_length(btrim(titulo)) between 3 and 80),
  cierra_en    timestamptz not null,
  evento_id    uuid unique references public.eventos (id) on delete set null,
  creado       timestamptz not null default now()
);
comment on table public.votaciones_dia is '¿Qué día les queda? (s63-1): votación del día antes de armar unas ganas. Votar no apunta. La ven los miembros 18+ de la comunidad; se crea solo con proponer_dias().';
create index votaciones_dia_comunidad_idx on public.votaciones_dia (comunidad_id, cierra_en);
create index votaciones_dia_propuso_idx on public.votaciones_dia (propuso_id, cierra_en);

create table public.votaciones_opciones (
  id          uuid primary key default gen_random_uuid(),
  votacion_id uuid not null references public.votaciones_dia (id) on delete cascade,
  inicia_en   timestamptz not null,
  unique (votacion_id, inicia_en)
);
comment on table public.votaciones_opciones is '¿Qué día les queda? (s63-1): los 2 o 3 horarios de una votación.';

create table public.votaciones_votos (
  opcion_id uuid not null references public.votaciones_opciones (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  creado    timestamptz not null default now(),
  primary key (opcion_id, perfil_id)
);
comment on table public.votaciones_votos is '¿Qué día les queda? (s63-1): quién marcó qué horario. Nadie la lee desde la app; hacia afuera solo salen conteos (dias_de).';
create index votaciones_votos_perfil_idx on public.votaciones_votos (perfil_id);

alter table public.votaciones_dia enable row level security;
alter table public.votaciones_opciones enable row level security;
alter table public.votaciones_votos enable row level security;
revoke all on public.votaciones_dia, public.votaciones_opciones, public.votaciones_votos from anon, authenticated;
grant select (id, comunidad_id, titulo, cierra_en, evento_id, creado) on public.votaciones_dia to authenticated;
grant select (id, votacion_id, inicia_en) on public.votaciones_opciones to authenticated;

-- ¿Puedo ver y votar en esta comunidad? Miembro de una abierta y 18+.
create or replace function public.puede_votar_dia(p_comunidad uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.es_adulto((select auth.uid()))
     and exists (
       select 1 from public.miembros m join public.comunidades c on c.id = m.comunidad_id
       where m.comunidad_id = p_comunidad and m.perfil_id = (select auth.uid()) and c.tipo = 'abierta'
     )
$$;
revoke execute on function public.puede_votar_dia(uuid) from public, anon;
grant execute on function public.puede_votar_dia(uuid) to authenticated;

create policy votaciones_dia_ver on public.votaciones_dia for select to authenticated
  using (public.puede_votar_dia(comunidad_id));
create policy votaciones_opciones_ver on public.votaciones_opciones for select to authenticated
  using (exists (select 1 from public.votaciones_dia v where v.id = votacion_id and public.puede_votar_dia(v.comunidad_id)));

create or replace function public.proponer_dias(p_comunidad uuid, p_titulo text, p_horarios timestamptz[]) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid := (select auth.uid());
  v_cantidad integer := coalesce(array_length(p_horarios, 1), 0);
  v_primero timestamptz;
  v_id uuid;
begin
  if v_yo is null or not public.es_adulto(v_yo) then
    raise exception 'Para proponer días hace falta tener 18 o más.';
  end if;
  if not exists (select 1 from public.comunidades where id = p_comunidad and tipo = 'abierta') then
    raise exception 'Solo se proponen días en una comunidad abierta.';
  end if;
  if not public.puede_votar_dia(p_comunidad) then
    raise exception 'Primero uníte a la comunidad.';
  end if;
  if (select count(*) from public.miembros where comunidad_id = p_comunidad) < public.nace_comunidad() then
    raise exception 'La comunidad todavía no nació. Invitá y armamos.';
  end if;
  if v_cantidad not between 2 and 3
     or (select count(distinct h) from unnest(p_horarios) h where h is not null) <> v_cantidad then
    raise exception 'Poné 2 o 3 horarios distintos.';
  end if;
  select min(h) into v_primero from unnest(p_horarios) h;
  if v_primero < now() + interval '72 hours' then
    raise exception 'El primer horario tiene que ser en 3 días o más.';
  end if;

  -- Aparta el perfil mientras cuenta, para que dos toques a la vez no se salten el tope.
  perform 1 from public.perfiles where id = v_yo for no key update;
  if (select count(*) from public.votaciones_dia where propuso_id = v_yo and cierra_en > now()) >= 2 then
    raise exception 'Ya tenés 2 votaciones abiertas. Esperá a que cierre una.';
  end if;

  insert into public.votaciones_dia (comunidad_id, propuso_id, titulo, cierra_en)
  values (p_comunidad, v_yo, public.texto_publicable(btrim(p_titulo)),
          least(now() + interval '3 days', v_primero - interval '48 hours'))
  returning id into v_id;

  with nuevas as (
    insert into public.votaciones_opciones (votacion_id, inicia_en)
    select v_id, h from unnest(p_horarios) h
    returning id
  )
  insert into public.votaciones_votos (opcion_id, perfil_id) select id, v_yo from nuevas;

  return v_id;
end
$$;
comment on function public.proponer_dias(uuid, text, timestamptz[]) is '¿Qué día les queda?: un miembro 18+ de una comunidad abierta ya nacida propone 2 o 3 horarios (el primero a 72 h o más). Cierra a los 3 días o 48 h antes del primero. Quien propone queda votando todos.';
revoke execute on function public.proponer_dias(uuid, text, timestamptz[]) from public, anon;
grant execute on function public.proponer_dias(uuid, text, timestamptz[]) to authenticated;

create or replace function public.votar_dias(p_votacion uuid, p_opciones uuid[]) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid := (select auth.uid());
  v public.votaciones_dia%rowtype;
begin
  select * into v from public.votaciones_dia where id = p_votacion;
  if not found or not public.puede_votar_dia(v.comunidad_id) then
    raise exception 'Esta votación es de una comunidad de la que no sos parte.';
  end if;
  if now() >= v.cierra_en then
    raise exception 'La votación ya cerró.';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_opciones, '{}')) o
    where not exists (select 1 from public.votaciones_opciones vo where vo.id = o and vo.votacion_id = p_votacion)
  ) then
    raise exception 'Ese horario no es de esta votación.';
  end if;

  delete from public.votaciones_votos vv
    using public.votaciones_opciones vo
    where vo.id = vv.opcion_id and vo.votacion_id = p_votacion and vv.perfil_id = v_yo;
  insert into public.votaciones_votos (opcion_id, perfil_id)
    select distinct o, v_yo from unnest(coalesce(p_opciones, '{}')) o;
end
$$;
comment on function public.votar_dias(uuid, uuid[]) is '¿Qué día les queda?: un miembro 18+ marca sus horarios mientras la votación está abierta. Reemplaza lo suyo; vacío = quitar.';
revoke execute on function public.votar_dias(uuid, uuid[]) from public, anon;
grant execute on function public.votar_dias(uuid, uuid[]) to authenticated;

create or replace function public.dias_de(p_comunidad uuid)
  returns table (votacion_id uuid, titulo text, cierra_en timestamptz, evento_id uuid, propuse boolean,
                 votaron_otros boolean, opcion_id uuid, inicia_en timestamptz, cuantos integer, mia boolean)
  language sql stable security definer set search_path = '' as $$
  select v.id, v.titulo, v.cierra_en, v.evento_id, v.propuso_id = (select auth.uid()),
         exists (select 1 from public.votaciones_votos x join public.votaciones_opciones xo on xo.id = x.opcion_id
                 where xo.votacion_id = v.id and x.perfil_id <> v.propuso_id),
         o.id, o.inicia_en,
         (select count(*) from public.votaciones_votos x where x.opcion_id = o.id)::integer,
         exists (select 1 from public.votaciones_votos x where x.opcion_id = o.id and x.perfil_id = (select auth.uid()))
  from public.votaciones_dia v
  join public.votaciones_opciones o on o.votacion_id = v.id
  where v.comunidad_id = p_comunidad
    and public.puede_votar_dia(p_comunidad)
    and (select max(oo.inicia_en) from public.votaciones_opciones oo where oo.votacion_id = v.id) > now()
  order by v.cierra_en, v.id, o.inicia_en
$$;
comment on function public.dias_de(uuid) is '¿Qué día les queda?: las votaciones vigentes de una comunidad, por horario: cuántas personas lo marcaron (nunca quiénes) y si lo marqué yo. Solo a miembros 18+.';
revoke execute on function public.dias_de(uuid) from public, anon;
grant execute on function public.dias_de(uuid) to authenticated;
