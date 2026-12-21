-- =====================================================================
-- Aprobar solo el texto que leyó una persona de DORA (21 dic 2026, ítem s61-1).
--
-- Regla de fuego 3. Quien organiza puede cambiar el título o la descripción
-- entre que un admin los lee y toca "Aprobar": quedaba aprobado un texto que
-- nadie leyó. aprobar_evento_leido() recibe el texto que estaba en pantalla y,
-- si el de hoy es otro, no aprueba: las ganas siguen esperando.
--
--   · Una descripción vacía y ninguna descripción son lo mismo: en pantalla
--     las dos dicen "Sin descripción".
--   · La fila queda tomada (for update) desde que se compara hasta que se
--     aprueba: un cambio que llega en ese instante espera su turno.
--   · Lo demás lo sigue haciendo aprobar_evento(), que aprueba también el
--     lugar nuevo. Se queda abierta mientras se publica el código nuevo;
--     después se le puede quitar el permiso en otra migración.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.aprobar_evento_leido(p_evento uuid, p_titulo text, p_descripcion text) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  es_lo_leido boolean;
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa eventos.'; end if;
  select e.titulo is not distinct from p_titulo
         and nullif(e.descripcion, '') is not distinct from nullif(p_descripcion, '')
    into es_lo_leido
    from public.eventos e where e.id = p_evento and e.revision = 'pendiente'
    for update;
  -- Sin fila (ya se decidió o no existe) es_lo_leido queda null y el error lo da aprobar_evento().
  if not es_lo_leido then raise exception 'Cambió el texto mientras lo leías. Leelo otra vez.'; end if;
  perform public.aprobar_evento(p_evento);
end;
$$;
comment on function public.aprobar_evento_leido(uuid, text, text) is 'Solo admin: aprueba unas ganas que esperan revisión, solo si su título y su descripción son los que se leyeron.';

revoke execute on function public.aprobar_evento_leido(uuid, text, text) from public, anon;
grant execute on function public.aprobar_evento_leido(uuid, text, text) to authenticated;
