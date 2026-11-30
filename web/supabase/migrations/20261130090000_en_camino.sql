-- VOY EN CAMINO (s21-2): avisos de un toque antes de un encuentro presencial.
--
-- Tres estados, sin texto ni teléfonos (sin mensajes privados):
--   voy → "Voy en camino" · tarde → "Llego un poco tarde" · perdido → "No encuentro el lugar".
-- Una fila por persona y encuentro: el último toque gana.
-- Solo avisa quien está apuntada y confirmó ("Sí, voy"), en un presencial
-- vigente, de 2 h antes a 1 h después de la hora. "perdido" le deja un
-- aviso 'no_encuentra_lugar' a quien organiza (quien recibe).
-- Nadie escribe la tabla directo: todo pasa por avisar_en_camino().
-- Quien está apuntada ve solo cantidades; quien organiza (o un admin) ve
-- además los nombres con inicial (resumen_en_camino()).
-- Solo agrega una tabla, un tipo de aviso y dos funciones. No toca datos.

create table public.en_camino (
  evento_id   uuid not null references public.eventos (id) on delete cascade,
  perfil_id   uuid not null references public.perfiles (id) on delete cascade,
  estado      text not null check (estado in ('voy','tarde','perdido')),
  actualizado timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
comment on table public.en_camino is 'Voy en camino / Llego un poco tarde / No encuentro el lugar. Un aviso vigente por persona y encuentro; solo se escribe con avisar_en_camino().';

alter table public.en_camino enable row level security;
revoke all on public.en_camino from anon, authenticated;
grant select (evento_id, perfil_id, estado, actualizado) on public.en_camino to authenticated;
create policy en_camino_ver_el_propio on public.en_camino for select to authenticated
  using (perfil_id = (select auth.uid()));

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien','otra_vez','primer_recuerdo','seguis_yendo','quedaron_pocos','no_encuentra_lugar'));

-- ===== Avisar (un toque) ==============================================
create or replace function public.avisar_en_camino(p_evento uuid, p_estado text) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  ev record;
begin
  if yo is null then raise exception 'Iniciá sesión para avisar.'; end if;
  if p_estado is null or p_estado not in ('voy','tarde','perdido') then
    raise exception 'Ese aviso no existe.';
  end if;
  select e.modalidad, e.inicia_en, e.cancelado, e.organizador_id into ev
    from public.eventos e where e.id = p_evento;
  if not found or ev.modalidad <> 'presencial' or ev.cancelado then
    raise exception 'Este encuentro no admite avisos de camino.';
  end if;
  if not exists (
    select 1 from public.inscripciones i
    where i.evento_id = p_evento and i.perfil_id = yo and i.confirmado_en is not null
  ) then
    raise exception 'Solo quien está apuntada y confirmó puede avisar.';
  end if;
  if now() < ev.inicia_en - interval '2 hours' or now() > ev.inicia_en + interval '1 hour' then
    raise exception 'Los avisos se abren 2 h antes y se cierran 1 h después de la hora.';
  end if;

  insert into public.en_camino (evento_id, perfil_id, estado)
    values (p_evento, yo, p_estado)
    on conflict (evento_id, perfil_id) do update set estado = excluded.estado, actualizado = now();

  if p_estado = 'perdido' and ev.organizador_id <> yo then
    insert into public.avisos (perfil_id, tipo, evento_id, sobre_perfil)
      values (ev.organizador_id, 'no_encuentra_lugar', p_evento, yo)
      on conflict (perfil_id, evento_id, tipo)
      do update set sobre_perfil = excluded.sobre_perfil, creado = now(), leido_en = null;
  end if;
end $$;

-- ===== Resumen: cantidades para todos, nombres solo para quien organiza =
create or replace function public.resumen_en_camino(p_evento uuid)
  returns table (estado text, cantidad integer, nombres text[])
  language plpgsql stable security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  organiza boolean;
begin
  select (e.organizador_id = yo) or public.es_admin() into organiza
    from public.eventos e where e.id = p_evento;
  if organiza is null then return; end if;
  if not organiza and not exists (
    select 1 from public.inscripciones i where i.evento_id = p_evento and i.perfil_id = yo
  ) then return; end if;

  return query
    select c.estado,
           count(*)::integer,
           case when organiza
             then array_agg(public.nombre_con_inicial(p.nombre) order by c.actualizado)
           end
    from public.en_camino c
    join public.perfiles p on p.id = c.perfil_id
    where c.evento_id = p_evento
    group by c.estado
    order by c.estado;
end $$;

revoke execute on function public.avisar_en_camino(uuid, text), public.resumen_en_camino(uuid) from public, anon;
grant execute on function public.avisar_en_camino(uuid, text), public.resumen_en_camino(uuid) to authenticated;
