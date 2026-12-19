-- =====================================================================
-- Quién arma esto, la base (19 dic 2026, ítem s57-1).
--
-- Antes del "Yo también", quien abre el enlace de unas ganas sin cuenta puede
-- saber en qué se apoya la confianza, sin saber quién las arma:
--   · revisado_este: es presencial y una persona de DORA lo aprobó
--   · encuentros: cuántos encuentros pasados de quien organiza juntaron 3 o más
--   · llegaron: cuántas personas distintas llegaron a esos encuentros
--
-- Cifras que no se inflan, como en panel_de_comunidad: solo llegadas
-- verificadas, sin contar a quien organiza ni cuentas de menos de 7 días.
-- Un encuentro con menos de 3 no suma y, si no hay ninguno, los dos números
-- van vacíos: con tan pocas personas, un número ya dice demasiado.
--
-- Responde para las mismas ganas que vista_publica_ganas (que no cambia),
-- menos las de una institución. Nunca devuelve nombre, id ni foto de nadie.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.confianza_publica_ganas(p_evento uuid)
returns table (revisado_este boolean, encuentros integer, llegaron integer)
  language sql stable security definer set search_path = '' as $$
  with estas as (
    select e.organizador_id, e.revision = 'aprobada' and e.modalidad = 'presencial' as revisado_este
    from public.eventos e
    left join public.comunidades c on c.id = e.comunidad_id
    where e.id = p_evento
      and not e.cancelado
      and e.revision in ('no_requiere','aprobada')
      and e.publico <> 'estudiantes'
      and c.tipo is distinct from 'institucion'
      and e.inicia_en > now()
  ),
  llegadas_que_cuentan as (
    select l.evento_id, l.perfil_id
    from estas
    join public.eventos e on e.organizador_id = estas.organizador_id
    left join public.comunidades c on c.id = e.comunidad_id
    join public.llegadas l on l.evento_id = e.id
    join public.perfiles p on p.id = l.perfil_id
    where not e.cancelado
      and e.publico <> 'estudiantes'
      and c.tipo is distinct from 'institucion'
      and e.inicia_en + make_interval(mins => e.duracion_min) <= now()
      and l.verificada
      and l.perfil_id <> e.organizador_id
      and p.creado <= now() - interval '7 days'
  ),
  con_historia as (
    select q.evento_id from llegadas_que_cuentan q group by q.evento_id having count(*) >= 3
  ),
  historia as (
    select count(distinct q.evento_id)::integer as encuentros, count(distinct q.perfil_id)::integer as llegaron
    from llegadas_que_cuentan q
    where q.evento_id in (select h.evento_id from con_historia h)
  )
  select estas.revisado_este, nullif(historia.encuentros, 0), nullif(historia.llegaron, 0)
  from estas cross join historia
$$;
comment on function public.confianza_publica_ganas(uuid) is 'Lo que ve sin cuenta quien abre unas ganas que vienen: si una persona las revisó y cuánta gente llegó antes con quien las arma (desde 3). Solo números, nunca quién.';

revoke execute on function public.confianza_publica_ganas(uuid) from public;
grant execute on function public.confianza_publica_ganas(uuid) to anon, authenticated;
