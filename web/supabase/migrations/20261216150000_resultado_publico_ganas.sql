-- =====================================================================
-- ¿Se armó?: el enlace de unas ganas que ya pasaron cuenta el resultado,
-- sin cuenta (16 dic 2026, ítem t04).
--
-- Solo números: qué, día, zona, modalidad, mínimo, cuántos se sumaron, si se
-- armó y cuántos llegaron verificados. Nunca quiénes, ni la hora, ni el lugar.
-- Con menos de 3 llegadas verificadas, `llegaron` viene vacío: con tan pocas
-- personas, un número ya dice demasiado.
--
-- Solo cuando el encuentro ya terminó (mientras pasa no se cuenta nada).
-- No salen: canceladas, en revisión o rechazadas, de estudiantes ni de una
-- institución. vista_publica_ganas (las que vienen) no cambia.
--
-- El mínimo según riesgo se calcula hoy, y puede bajar de 5 a 3 si esa gente
-- coincidió DESPUÉS en otro encuentro. Por eso el mínimo bajo solo vale si en
-- su momento hubo aviso "se_armo"; si no, manda el que guardó el encuentro.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.resultado_publico_ganas(p_evento uuid)
returns table (titulo text, dia date, zona text, modalidad text, minimo integer, sumados integer, se_armo boolean, llegaron integer)
  language sql stable security definer set search_path = '' as $$
  with pasada as (
    select e.id, e.titulo, e.inicia_en, e.modalidad, e.minimo as minimo_guardado, l.zona,
           public.minimo_efectivo(e.id) as minimo_de_hoy,
           public.cupos_ocupados(e.id) as sumados,
           (select count(*) from public.llegadas ll where ll.evento_id = e.id and ll.verificada)::integer as llegaron
    from public.eventos e
    left join public.lugares l on l.id = e.lugar_id
    left join public.comunidades c on c.id = e.comunidad_id
    where e.id = p_evento
      and not e.cancelado
      and e.revision in ('no_requiere','aprobada')
      and e.publico <> 'estudiantes'
      and c.tipo is distinct from 'institucion'
      and e.inicia_en + make_interval(mins => e.duracion_min) <= now()
  ),
  con_minimo as (
    select p.*, case when p.sumados >= p.minimo_de_hoy and not public.se_armo(p.id) then p.minimo_guardado else p.minimo_de_hoy end as minimo
    from pasada p
  )
  select m.titulo, (m.inicia_en at time zone 'America/Guatemala')::date, m.zona, m.modalidad, m.minimo, m.sumados,
         m.sumados >= m.minimo,
         case when m.llegaron >= 3 then m.llegaron end
  from con_minimo m
$$;
comment on function public.resultado_publico_ganas(uuid) is 'Lo que ve sin cuenta quien abre unas ganas que ya pasaron: si se armó y cuántos llegaron. Solo conteos, nunca personas, hora ni lugar exacto.';

revoke execute on function public.resultado_publico_ganas(uuid) from public;
grant execute on function public.resultado_publico_ganas(uuid) to anon, authenticated;
