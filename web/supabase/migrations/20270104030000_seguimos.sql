-- =====================================================================
-- ¿SEGUIMOS? (1/2) · la comunidad callada y su aviso (27 dic 2026, ítem s71-1).
--
-- Diciembre enfría comunidades y la primera semana de enero decide si vuelven.
-- Una comunidad está callada si su último encuentro armado empezó hace 14 días
-- o más, no tiene ganas abiertas y ya tuvo 2 encuentros hechos o más (la misma
-- regla que dominio/seguimos.ts: DIAS_DE_SILENCIO y ENCUENTROS_HECHOS_MINIMOS).
--
--   · organiza_la_comunidad(comunidad): quien organizó su último encuentro
--     armado; en una comunidad de institución, solo su gestor verificado
--     (así, con estudiantes, el aviso va solo a su admin).
--   · avisar_si_esta_callada(comunidad): la llama la pantalla (s71-2) al abrir
--     la comunidad. Solo quien organiza (si no, error). Si está callada, deja
--     el aviso 'comunidad_callada' en su campana, una vez por silencio (único
--     por último encuentro) y nunca más de uno por semana por comunidad, y
--     devuelve lo que la tarjeta necesita. Sin cron. Si no está callada, nada.
--   · seguimos_ahora_no: los 'Ahora no' de quien organiza. Cada quien inserta y
--     lee solo los suyos; nadie lee los de otra persona.
--
-- Solo agrega (y amplía la lista de tipos de aviso). No toca datos. Segura en vivo.
-- =====================================================================

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien','otra_vez','primer_recuerdo','seguis_yendo','quedaron_pocos','no_encuentra_lugar','cancelada','hay_dia','comunidad_callada'));

-- El último encuentro armado (no cancelado, ya empezado) de una comunidad.
create or replace function public.ultimo_armado(p_comunidad uuid) returns uuid
  language sql stable security definer set search_path = '' as $$
  select e.id from public.eventos e
  where e.comunidad_id = p_comunidad and not e.cancelado and e.inicia_en <= now() and public.se_armo(e.id)
  order by e.inicia_en desc limit 1
$$;
revoke execute on function public.ultimo_armado(uuid) from public, anon, authenticated;

create or replace function public.organiza_la_comunidad(p_comunidad uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select case
    when (select tipo from public.comunidades where id = p_comunidad) = 'institucion'
      then public.es_gestor_verificado(p_comunidad)
    else exists (
      select 1 from public.eventos
      where id = public.ultimo_armado(p_comunidad) and organizador_id = (select auth.uid())
    )
  end
$$;
comment on function public.organiza_la_comunidad(uuid) is '¿Seguimos? (s71-1): quien organizó el último encuentro armado de la comunidad; en una de institución, solo su gestor verificado.';
revoke execute on function public.organiza_la_comunidad(uuid) from public, anon;
grant execute on function public.organiza_la_comunidad(uuid) to authenticated;

create table public.seguimos_ahora_no (
  id             uuid primary key default gen_random_uuid(),
  comunidad_id   uuid not null references public.comunidades (id) on delete cascade,
  organizador_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  creado         timestamptz not null default now()
);
create index seguimos_ahora_no_comunidad on public.seguimos_ahora_no (comunidad_id, organizador_id, creado);
alter table public.seguimos_ahora_no enable row level security;
revoke all on public.seguimos_ahora_no from anon, authenticated;
grant select (id, comunidad_id, organizador_id, creado) on public.seguimos_ahora_no to authenticated;
grant insert (comunidad_id) on public.seguimos_ahora_no to authenticated;

create policy "seguimos_ahora_no: cada quien lee lo suyo" on public.seguimos_ahora_no
  for select to authenticated using (organizador_id = (select auth.uid()));
create policy "seguimos_ahora_no: solo quien organiza" on public.seguimos_ahora_no
  for insert to authenticated
  with check (organizador_id = (select auth.uid()) and public.organiza_la_comunidad(comunidad_id));

create or replace function public.avisar_si_esta_callada(p_comunidad uuid)
  returns table (ultimo_encuentro uuid, ultima_en timestamptz, llegaron integer, ahora_no_seguidos integer)
  language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid := (select auth.uid());
  v_ultimo uuid := public.ultimo_armado(p_comunidad);
  v_ultima_en timestamptz;
begin
  if v_yo is null or not public.organiza_la_comunidad(p_comunidad) then
    raise exception 'Solo quien organiza esta comunidad puede ver esto.';
  end if;
  if v_ultimo is null then return; end if;
  select e.inicia_en into v_ultima_en from public.eventos e where e.id = v_ultimo;

  if v_ultima_en > now() - interval '14 days'
     or exists (select 1 from public.eventos e
                where e.comunidad_id = p_comunidad and not e.cancelado and e.inicia_en > now())
     or (select count(*) from public.eventos e
         where e.comunidad_id = p_comunidad and not e.cancelado and e.inicia_en <= now() and public.se_armo(e.id)) < 2
  then
    return;
  end if;

  if not exists (
    select 1 from public.avisos a join public.eventos e on e.id = a.evento_id
    where a.perfil_id = v_yo and a.tipo = 'comunidad_callada' and e.comunidad_id = p_comunidad
      and a.creado > now() - interval '7 days'
  ) then
    insert into public.avisos (perfil_id, tipo, evento_id) values (v_yo, 'comunidad_callada', v_ultimo)
      on conflict (perfil_id, evento_id, tipo) do nothing;
  end if;

  return query select
    v_ultimo,
    v_ultima_en,
    (select count(*)::integer from public.llegadas l where l.evento_id = v_ultimo and l.verificada),
    (select count(*)::integer from public.seguimos_ahora_no s
      where s.comunidad_id = p_comunidad and s.organizador_id = v_yo and s.creado > v_ultima_en);
end
$$;
comment on function public.avisar_si_esta_callada(uuid) is '¿Seguimos? (s71-1): si la comunidad está callada (14+ días, sin ganas abiertas, 2+ encuentros), avisa a quien organiza una vez por silencio y máximo 1 por semana, y devuelve el último encuentro, cuántos llegaron y sus "Ahora no" desde entonces.';
revoke execute on function public.avisar_si_esta_callada(uuid) from public, anon;
grant execute on function public.avisar_si_esta_callada(uuid) to authenticated;
