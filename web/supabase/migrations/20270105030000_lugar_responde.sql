-- =====================================================================
-- "EL LUGAR RESPONDE" (1/2) · enlace de un solo encuentro para que el
-- lugar confirme (28 dic 2026, ítem s25-1).
--
-- "Avisale al lugar" manda un WhatsApp, pero nunca sabíamos si alguien lo
-- leyó. Ahora el mensaje puede llevar un enlace /lugar/CODIGO para que quien
-- lo recibe toque "Los esperamos" o "Hoy no podemos", sin cuenta.
--
--   · aviso_lugar: uno por encuentro. Se guarda solo el hash del código
--     (sha256, el mismo de "Seguí mi encuentro"), nunca el código.
--     La respuesta la leen quien organiza, quienes van y admins.
--   · crear_aviso_lugar(evento): solo quien organiza un presencial vigente
--     (no cancelado, que no terminó). Devuelve el código una sola vez; si se
--     vuelve a pedir antes de que respondan, el enlace viejo deja de servir.
--     Nunca en comunidades de institución ni con público de estudiantes.
--   · ver_aviso_lugar(codigo): sin cuenta. Solo 4 campos: nombre del lugar,
--     cuándo empieza, cuántos van y la respuesta (si ya hubo). Nada de
--     nombres, fotos ni teléfonos.
--   · responder_aviso_lugar(codigo, respuesta): sin cuenta. Una sola
--     respuesta, antes de que termine el encuentro; quien organiza no puede
--     responderse a sí mismo. Deja el aviso 'lugar_respondio' en su campana.
--
-- Reglas espejo y textos: web/src/dominio/lugar-responde.ts.
-- Solo agrega (y amplía la lista de tipos de aviso). No toca datos. Segura en vivo.
-- =====================================================================

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien','otra_vez','primer_recuerdo','seguis_yendo','quedaron_pocos','no_encuentra_lugar','cancelada','hay_dia','comunidad_callada','lugar_respondio'));

create table public.aviso_lugar (
  evento_id     uuid primary key references public.eventos (id) on delete cascade,
  codigo_hash   text not null unique check (codigo_hash ~ '^[0-9a-f]{64}$'),
  respuesta     text check (respuesta in ('los_esperamos', 'hoy_no')),
  respondido_en timestamptz,
  creado        timestamptz not null default now(),
  check ((respuesta is null) = (respondido_en is null))
);
comment on table public.aviso_lugar is 'El lugar responde (s25-1): el hash del enlace que recibe el lugar de un encuentro y su única respuesta.';

alter table public.aviso_lugar enable row level security;
revoke all on public.aviso_lugar from anon, authenticated;
grant select (evento_id, respuesta, respondido_en, creado) on public.aviso_lugar to authenticated;

create policy "aviso_lugar: quien organiza, quienes van y admins" on public.aviso_lugar
  for select to authenticated
  using (public.es_organizador(evento_id) or public.esta_inscrito(evento_id) or public.es_admin());

-- Un presencial al que se le puede avisar al lugar: vigente y nunca de institución ni de estudiantes.
create or replace function public.puede_avisar_al_lugar(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eventos e
    left join public.comunidades c on c.id = e.comunidad_id
    where e.id = p_evento
      and e.modalidad = 'presencial' and e.lugar_id is not null and not e.cancelado
      and e.publico <> 'estudiantes'
      and coalesce(c.tipo, '') <> 'institucion'
      and now() < e.inicia_en + make_interval(mins => e.duracion_min)
  )
$$;

create or replace function public.crear_aviso_lugar(p_evento uuid) returns text
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_codigo text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null or not public.es_organizador(p_evento) then
    raise exception 'Solo quien organiza puede avisarle al lugar.';
  end if;
  if not public.puede_avisar_al_lugar(p_evento) then
    raise exception 'Este encuentro no lleva enlace para el lugar.';
  end if;
  if exists (select 1 from public.aviso_lugar where evento_id = p_evento and respuesta is not null) then
    raise exception 'El lugar ya respondió.';
  end if;
  insert into public.aviso_lugar (evento_id, codigo_hash) values (p_evento, public.hash_de_seguimiento(v_codigo))
    on conflict (evento_id) do update set codigo_hash = excluded.codigo_hash, creado = now();
  return v_codigo;
end
$$;
comment on function public.crear_aviso_lugar(uuid) is 'El lugar responde (s25-1): código de un solo encuentro para el lugar; solo quien organiza, se devuelve una vez.';

-- El aviso vigente de un código (o nada): mismo filtro para ver y para responder.
create or replace function public.aviso_lugar_de(p_codigo text) returns uuid
  language sql stable security definer set search_path = '' as $$
  select a.evento_id from public.aviso_lugar a
  where p_codigo ~ '^[0-9a-f]{64}$'
    and a.codigo_hash = public.hash_de_seguimiento(p_codigo)
    and public.puede_avisar_al_lugar(a.evento_id)
$$;

create or replace function public.ver_aviso_lugar(p_codigo text)
  returns table (lugar text, inicia_en timestamptz, apuntados integer, respuesta text)
  language sql stable security definer set search_path = '' as $$
  select l.nombre, e.inicia_en, public.cupos_ocupados(e.id)::integer, a.respuesta
  from public.aviso_lugar a
  join public.eventos e on e.id = a.evento_id
  join public.lugares l on l.id = e.lugar_id
  where a.evento_id = public.aviso_lugar_de(p_codigo)
$$;
comment on function public.ver_aviso_lugar(text) is 'El lugar responde (s25-1): sin cuenta, solo lugar, cuándo, cuántos van y la respuesta. Nunca personas.';

create or replace function public.responder_aviso_lugar(p_codigo text, p_respuesta text) returns void
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_evento uuid := public.aviso_lugar_de(p_codigo);
  v_organiza uuid;
begin
  if p_respuesta is null or p_respuesta not in ('los_esperamos', 'hoy_no') then
    raise exception 'Respuesta no válida.';
  end if;
  if v_evento is null then
    raise exception 'Este enlace ya no sirve.';
  end if;
  select organizador_id into v_organiza from public.eventos where id = v_evento;
  if auth.uid() is not null and auth.uid() = v_organiza then
    raise exception 'Este enlace es para el lugar.';
  end if;
  update public.aviso_lugar set respuesta = p_respuesta, respondido_en = now()
    where evento_id = v_evento and respuesta is null;
  if not found then
    raise exception 'El lugar ya respondió.';
  end if;
  insert into public.avisos (perfil_id, tipo, evento_id) values (v_organiza, 'lugar_respondio', v_evento)
    on conflict (perfil_id, evento_id, tipo) do nothing;
end
$$;
comment on function public.responder_aviso_lugar(text, text) is 'El lugar responde (s25-1): sin cuenta, una sola respuesta antes de que termine el encuentro; avisa a quien organiza.';

revoke execute on function public.puede_avisar_al_lugar(uuid), public.crear_aviso_lugar(uuid), public.aviso_lugar_de(text),
  public.ver_aviso_lugar(text), public.responder_aviso_lugar(text, text) from public, anon, authenticated;
grant execute on function public.crear_aviso_lugar(uuid) to authenticated;
grant execute on function public.ver_aviso_lugar(text), public.responder_aviso_lugar(text, text) to anon, authenticated;
