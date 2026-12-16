-- =====================================================================
-- /se-arma: las ganas que se están armando, sin cuenta (15 dic 2026, ítem t03).
--
-- El enlace de la bio de TikTok abre una lista, no unas ganas sueltas.
-- Devuelve hasta 10 ganas a las que todavía se puede entrar, con lo mismo
-- que ya muestra ganas_publicas_de_comunidad: qué, día, zona, mínimo y
-- cuántos van. Nunca quiénes son, ni la hora, ni el lugar exacto.
--
-- No salen: canceladas, pasadas, en revisión o rechazadas, de estudiantes,
-- de una institución, de una comunidad que no nació, llenas, ni las que ya
-- cerraron (mismas reglas de validar_inscripcion()).
-- Primero las que menos faltan; las que ya se armaron van al final.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.ganas_por_armarse()
returns table (id uuid, titulo text, dia date, zona text, modalidad text, minimo integer, van integer)
  language sql stable security definer set search_path = '' as $$
  with abiertas as (
    select e.id, e.titulo, e.inicia_en, e.cierra_en, e.modalidad, e.maximo, l.zona,
           public.minimo_efectivo(e.id) as minimo,
           public.cupos_ocupados(e.id) as van
    from public.eventos e
    left join public.lugares l on l.id = e.lugar_id
    left join public.comunidades_resumen c on c.id = e.comunidad_id
    where not e.cancelado
      and e.revision in ('no_requiere','aprobada')
      and e.publico <> 'estudiantes'
      and e.inicia_en > now()
      and (e.comunidad_id is null or (c.tipo = 'abierta' and c.nacio))
  )
  select a.id, a.titulo, (a.inicia_en at time zone 'America/Guatemala')::date, a.zona, a.modalidad, a.minimo, a.van
  from abiertas a
  where (a.maximo is null or a.van < a.maximo)
    and (now() <= a.cierra_en
         or (now() <= public.ultima_inscripcion(a.modalidad, a.inicia_en) and (a.van >= a.minimo or public.se_armo(a.id))))
  order by a.van >= a.minimo, a.minimo - a.van, a.inicia_en
  limit 10
$$;
comment on function public.ganas_por_armarse() is 'Lo que ve /se-arma sin cuenta: hasta 10 ganas de adultos que aceptan gente. Nunca personas, hora ni lugar exacto.';

revoke execute on function public.ganas_por_armarse() from public;
grant execute on function public.ganas_por_armarse() to anon, authenticated;
