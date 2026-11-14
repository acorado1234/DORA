-- =====================================================================
-- Compartir una comunidad (14 nov 2026, s5-9).
--
-- Quien abre el enlace de una comunidad sin tener cuenta ve una vista
-- previa: nombre, de qué se trata, cuántos son, cómo se entra, quién lo
-- invitó (si el enlace trae un código válido de un miembro) y hasta 3
-- próximas ganas (qué, día y zona). Nada más: ni quiénes son, ni lugar
-- exacto, ni hora, ni el muro. Nunca comunidades de institución.
-- Las próximas ganas solo si la comunidad ya nació (igual que adentro).
--
-- Solo agrega dos funciones (para anon y authenticated). No toca datos.
-- Segura en vivo.
-- =====================================================================

create or replace function public.vista_publica_comunidad(p_slug text, p_codigo text default null)
returns table (nombre text, descripcion text, area text, color text, miembros integer, nacio boolean, forma_de_entrar text, invita text)
  language sql stable security definer set search_path = '' as $$
  select c.nombre, c.descripcion, c.area, c.color, c.miembros, c.nacio, c.forma_de_entrar,
         (select public.nombre_con_inicial(p.nombre) from public.perfiles p
           where p.id = public.invitador_de_comunidad(p_codigo, c.id))
  from public.comunidades_resumen c
  where c.slug = p_slug and c.tipo = 'abierta'
$$;

create or replace function public.ganas_publicas_de_comunidad(p_slug text)
returns table (id uuid, titulo text, dia date, zona text, modalidad text, minimo integer, van integer)
  language sql stable security definer set search_path = '' as $$
  select e.id, e.titulo, (e.inicia_en at time zone 'America/Guatemala')::date, l.zona, e.modalidad, e.minimo,
         public.cupos_ocupados(e.id)
  from public.eventos e
  join public.comunidades_resumen c on c.id = e.comunidad_id
  left join public.lugares l on l.id = e.lugar_id
  where c.slug = p_slug and c.tipo = 'abierta' and c.nacio
    and not e.cancelado
    and e.revision in ('no_requiere','aprobada')
    and e.publico <> 'estudiantes'
    and e.inicia_en > now()
  order by e.inicia_en
  limit 3
$$;

revoke execute on function public.vista_publica_comunidad(text, text), public.ganas_publicas_de_comunidad(text) from public;
grant execute on function public.vista_publica_comunidad(text, text), public.ganas_publicas_de_comunidad(text) to anon, authenticated;
