-- =====================================================================
-- ¿QUÉ DÍA LES QUEDA? (4/3) · a las 48 h sin armarse, la toma quien votó el día ganador (24 dic 2026, ítem s63-4).
--
-- Si quien propuso no arma las ganas, la votación no se pierde: 48 h después
-- del cierre, cualquiera que votó el día ganador puede armarlas con el mismo
-- formulario (?votacion=) y las mismas reglas (revisión incluida).
--
--   · dia_ganador_de(votacion): el horario con más votos; si empatan, el más
--     temprano; ninguno si solo votó quien propuso. Igual que dominio/que-dia.ts.
--   · ligar_votacion: quien propuso, como antes (cualquier opción). Otra
--     persona, solo si votó el ganador, pasaron 48 h del cierre y las ganas son
--     a la hora del ganador. Sigue siendo una sola vez.
--   · El aviso 'hay_dia' no cambia: avisa a quienes votaron ese horario, menos
--     quien organiza (ahora puede ser quien propuso, si votó ese horario).
--
-- Solo create or replace. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.dia_ganador_de(p_votacion uuid) returns uuid
  language sql stable security definer set search_path = '' as $$
  select o.id
  from public.votaciones_dia v
  join public.votaciones_opciones o on o.votacion_id = v.id
  cross join lateral (select count(*) as votos from public.votaciones_votos x where x.opcion_id = o.id) c
  where v.id = p_votacion
    and c.votos > 0
    and exists (select 1 from public.votaciones_votos x join public.votaciones_opciones xo on xo.id = x.opcion_id
                where xo.votacion_id = v.id and x.perfil_id <> v.propuso_id)
  order by c.votos desc, o.inicia_en
  limit 1
$$;
comment on function public.dia_ganador_de(uuid) is '¿Qué día les queda? (s63-4): el horario ganador de una votación (más votos, empate el más temprano; ninguno si solo votó quien propuso). Igual que dominio/que-dia.ts.';
revoke execute on function public.dia_ganador_de(uuid) from public, anon, authenticated;

create or replace function public.ligar_votacion(p_votacion uuid, p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid := (select auth.uid());
  v public.votaciones_dia%rowtype;
  v_ganador uuid;
  v_propuse boolean;
begin
  select * into v from public.votaciones_dia where id = p_votacion for update;
  if not found then
    raise exception 'Solo quien propuso los días puede armarlas.';
  end if;
  if now() < v.cierra_en then
    raise exception 'La votación todavía no cerró.';
  end if;
  v_propuse := v.propuso_id = v_yo;
  v_ganador := public.dia_ganador_de(p_votacion);
  if not v_propuse then
    if v_ganador is null or not exists (
      select 1 from public.votaciones_votos x where x.opcion_id = v_ganador and x.perfil_id = v_yo
    ) then
      raise exception 'Solo quien propuso los días puede armarlas.';
    end if;
    if now() < v.cierra_en + interval '48 hours' then
      raise exception 'Quien propuso tiene 48 h para armarlas; después la podés tomar vos.';
    end if;
  end if;
  if v.evento_id is not null then
    raise exception 'Esta votación ya se armó.';
  end if;
  if not exists (
    select 1 from public.eventos e
    join public.votaciones_opciones vo on vo.votacion_id = v.id and vo.inicia_en = e.inicia_en
    where e.id = p_evento and e.organizador_id = v_yo and e.comunidad_id = v.comunidad_id and not e.cancelado
      and (v_propuse or vo.id = v_ganador)
  ) then
    raise exception 'Esas ganas no son a la hora de esta votación.';
  end if;

  update public.votaciones_dia set evento_id = p_evento where id = p_votacion;
  perform public.avisar_hay_dia(p_evento);
end
$$;
comment on function public.ligar_votacion(uuid, uuid) is '¿Qué día les queda? (s63-3 y s63-4): ata, una sola vez y con la votación cerrada, unas ganas a la hora de una opción. Quien propuso, cualquier opción; 48 h después del cierre, también quien votó el día ganador (solo a esa hora). Si ya están publicadas, avisa "Ya hay día".';
revoke execute on function public.ligar_votacion(uuid, uuid) from public, anon;
grant execute on function public.ligar_votacion(uuid, uuid) to authenticated;
