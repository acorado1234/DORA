-- =====================================================================
-- ¿QUÉ DÍA LES QUEDA? (3/3) · ganó el sábado, se arma y les avisa (22 dic 2026, ítem s63-3).
--
-- Al cerrar, quien propuso toca 'Armarlas' y arma unas ganas normales con el
-- día ganador (mismo formulario, mismas reglas, misma revisión). Al publicar:
--
--   · ligar_votacion(votacion, evento): como tomar_hueco. Solo quien propuso,
--     con la votación ya cerrada, unas ganas suyas de esa comunidad, sin
--     cancelar, a la hora de una de las opciones. Una sola vez.
--   · Aviso nuevo 'hay_dia' ("Ya hay día para …: ¿vas?") a quienes votaron ese
--     horario, menos quien organiza y nunca entre personas con bloqueo. Sale
--     cuando las ganas se publican: al ligar si ya están publicadas, o al
--     aprobarse si iban a revisión. Una vez por persona (único por aviso).
--   · Votar sigue sin apuntar: cada quien confirma con 'Yo también'. El mínimo
--     se cuenta con inscripciones, nunca con votos.
--
-- Solo agrega (y amplía la lista de tipos de aviso). No toca datos. Segura en vivo.
-- =====================================================================

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien','otra_vez','primer_recuerdo','seguis_yendo','quedaron_pocos','no_encuentra_lugar','cancelada','hay_dia'));

-- A quienes votaron el horario de estas ganas, si ya están publicadas.
create or replace function public.avisar_hay_dia(p_evento uuid) returns void
  language sql security definer set search_path = '' as $$
  insert into public.avisos (perfil_id, tipo, evento_id)
    select distinct vv.perfil_id, 'hay_dia', e.id
    from public.eventos e
    join public.votaciones_dia v on v.evento_id = e.id
    join public.votaciones_opciones vo on vo.votacion_id = v.id and vo.inicia_en = e.inicia_en
    join public.votaciones_votos vv on vv.opcion_id = vo.id
    where e.id = p_evento
      and e.revision in ('no_requiere','aprobada') and not e.cancelado
      and vv.perfil_id <> e.organizador_id
      and not exists (
        select 1 from public.bloqueos b
        where (b.quien_bloquea = vv.perfil_id and b.bloqueada = e.organizador_id)
           or (b.quien_bloquea = e.organizador_id and b.bloqueada = vv.perfil_id)
      )
  on conflict (perfil_id, evento_id, tipo) do nothing
$$;
comment on function public.avisar_hay_dia(uuid) is '¿Qué día les queda? (s63-3): avisa "Ya hay día" a quienes votaron el horario de unas ganas ligadas, si ya están publicadas. Menos quien organiza y sin bloqueos.';
revoke execute on function public.avisar_hay_dia(uuid) from public, anon, authenticated;

create or replace function public.ligar_votacion(p_votacion uuid, p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid := (select auth.uid());
  v public.votaciones_dia%rowtype;
begin
  select * into v from public.votaciones_dia where id = p_votacion for update;
  if not found or v.propuso_id is distinct from v_yo then
    raise exception 'Solo quien propuso los días puede armarlas.';
  end if;
  if now() < v.cierra_en then
    raise exception 'La votación todavía no cerró.';
  end if;
  if v.evento_id is not null then
    raise exception 'Esta votación ya se armó.';
  end if;
  if not exists (
    select 1 from public.eventos e
    join public.votaciones_opciones vo on vo.votacion_id = v.id and vo.inicia_en = e.inicia_en
    where e.id = p_evento and e.organizador_id = v_yo and e.comunidad_id = v.comunidad_id and not e.cancelado
  ) then
    raise exception 'Esas ganas no son a la hora de esta votación.';
  end if;

  update public.votaciones_dia set evento_id = p_evento where id = p_votacion;
  perform public.avisar_hay_dia(p_evento);
end
$$;
comment on function public.ligar_votacion(uuid, uuid) is '¿Qué día les queda? (s63-3): quien propuso ata, una sola vez y con la votación cerrada, unas ganas suyas de esa comunidad a la hora de una de las opciones. Si ya están publicadas, avisa "Ya hay día".';
revoke execute on function public.ligar_votacion(uuid, uuid) from public, anon;
grant execute on function public.ligar_votacion(uuid, uuid) to authenticated;

-- Las ganas ligadas que iban a revisión avisan cuando se aprueban.
create or replace function public.avisar_hay_dia_al_aprobar() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.avisar_hay_dia(new.id);
  return new;
end $$;
revoke execute on function public.avisar_hay_dia_al_aprobar() from public, anon, authenticated;

create trigger eventos_avisar_hay_dia
  after update of revision on public.eventos
  for each row when (old.revision = 'pendiente' and new.revision = 'aprobada')
  execute function public.avisar_hay_dia_al_aprobar();
