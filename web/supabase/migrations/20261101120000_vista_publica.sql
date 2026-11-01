-- =====================================================================
-- Ver las ganas antes de pedir cuenta (1 nov 2026, semana 4 de la ruta).
--
-- Quien abre el enlace de unas ganas sin tener cuenta ve una vista previa:
-- qué, qué día, en qué zona, de qué comunidad, cuántos faltan y quién lo
-- invitó (si el enlace trae un código válido). Nada más: ni lugar exacto,
-- ni hora, ni quiénes van, ni ids de personas. Eso se ve al sumarse.
-- Solo ganas publicadas, sin cancelar, que todavía no empiezan y que no son
-- para estudiantes.
--
-- Solo agrega una función (la única que puede usar alguien sin cuenta).
-- No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.vista_publica_ganas(p_evento uuid, p_codigo text default null)
returns table (titulo text, dia date, zona text, modalidad text, comunidad text, area text, minimo integer, van integer, invita text)
  language sql stable security definer set search_path = '' as $$
  select e.titulo,
         (e.inicia_en at time zone 'America/Guatemala')::date,
         l.zona,
         e.modalidad,
         c.nombre,
         c.area,
         e.minimo,
         public.cupos_ocupados(e.id),
         (select public.nombre_con_inicial(p.nombre)
            from public.invitaciones i
            join public.inscripciones x on x.evento_id = i.evento_id and x.perfil_id = i.perfil_id
            join public.perfiles p on p.id = i.perfil_id
           where i.codigo = p_codigo and i.evento_id = e.id)
  from public.eventos e
  left join public.lugares l on l.id = e.lugar_id
  left join public.comunidades c on c.id = e.comunidad_id
  where e.id = p_evento
    and not e.cancelado
    and e.revision in ('no_requiere','aprobada')
    and e.publico <> 'estudiantes'
    and e.inicia_en > now()
$$;

revoke execute on function public.vista_publica_ganas(uuid, text) from public;
grant execute on function public.vista_publica_ganas(uuid, text) to anon, authenticated;
