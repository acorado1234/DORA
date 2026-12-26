-- =====================================================================
-- "Pantalla del taller" (1/2) · s70-1, 26 dic 2026.
--
-- Para el proyector del salón en el taller con colegios: lo que se ve en
-- /taller/CODIGO/pantalla, sin cuenta. Solo números y el título de las
-- ganas: nunca nombre, foto, inicial ni id de una persona.
--
-- Mismo filtro que taller_por_codigo(): taller activo y ganas no
-- canceladas, aprobadas (o sin revisión), no de estudiantes y por venir.
-- Si no pasa, nada.
--
-- `entrados` (perfiles que llegaron por el enlace del taller) viene vacío
-- con menos de 5: se esconde en la base, no en la pantalla, para que un
-- número chico no diga demasiado frente al salón.
-- `faltan` usa minimo_efectivo(), igual que la tarjeta de las ganas, y
-- nunca baja de 0; viene vacío si ya se armó.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.pantalla_taller(p_codigo text)
  returns table (nombre text, entrados integer, titulo text, inicia_en timestamptz, faltan integer, se_armo boolean)
  language sql stable security definer set search_path = '' as $$
  with taller as (
    select t.id, t.nombre, e.id as evento_id, e.titulo, e.inicia_en,
           public.minimo_efectivo(e.id) as minimo,
           public.cupos_ocupados(e.id) as sumados,
           public.se_armo(e.id) as ya_se_armo,
           (select count(*) from public.origen_de_perfil o where o.taller_id = t.id and o.llego_de = 'taller')::integer as entrados
    from public.talleres t
    join public.eventos e on e.id = t.evento_id
    where t.codigo = upper(btrim(p_codigo))
      and t.activo
      and not e.cancelado
      and e.revision in ('no_requiere', 'aprobada')
      and e.publico <> 'estudiantes'
      and e.inicia_en > now()
  ),
  con_armado as (
    select tl.*, (tl.ya_se_armo or tl.sumados >= tl.minimo) as armado from taller tl
  )
  select c.nombre,
         case when c.entrados >= 5 then c.entrados end,
         c.titulo,
         c.inicia_en,
         case when not c.armado then greatest(c.minimo - c.sumados, 0) end,
         c.armado
  from con_armado c
$$;
comment on function public.pantalla_taller(text) is 'Lo que se proyecta en el taller: nombre del taller, entrados (vacío con menos de 5), título y hora de sus ganas, cuántas faltan o si se armó. Nunca personas.';

revoke execute on function public.pantalla_taller(text) from public;
grant execute on function public.pantalla_taller(text) to anon, authenticated;
