-- =====================================================================
-- Aprobar también lo que hace falta que se leyó (22 dic 2026, ítem s65-1).
--
-- Regla de fuego 3. "¿Hace falta algo?" (eventos_hace_falta) es texto que
-- ve quien va y que quien organiza escribe: hasta hoy el admin no lo veía al
-- revisar, y podía cambiar entre que se leía y se tocaba "Aprobar".
--
--   · aprobar_evento_leido() con 4 datos: además del título y la
--     descripción, compara lo que hace falta que estaba en pantalla. Vacío y
--     sin nada son lo mismo (en pantalla, la fila no sale).
--   · La de 3 datos (la que usa el código de antes, mientras se publica el
--     nuevo) pasa a llamar a la de 4 con "no hace falta nada": si las ganas
--     sí piden algo, no aprueba y al recargar se ve con el código nuevo.
--   · aprobar_evento() ya no se llama desde la app: se le quita el permiso.
--     Solo la usa aprobar_evento_leido() por dentro (security definer).
--
-- Solo agrega una función, cambia el cuerpo de otra y quita un permiso.
-- No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.aprobar_evento_leido(p_evento uuid, p_titulo text, p_descripcion text, p_hace_falta text) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  es_lo_leido boolean;
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa eventos.'; end if;
  select e.titulo is not distinct from p_titulo
         and nullif(e.descripcion, '') is not distinct from nullif(p_descripcion, '')
         and nullif(h.cosa, '') is not distinct from nullif(p_hace_falta, '')
    into es_lo_leido
    from public.eventos e
    left join public.eventos_hace_falta h on h.evento_id = e.id
    where e.id = p_evento and e.revision = 'pendiente'
    for update of e;
  -- Sin fila (ya se decidió o no existe) es_lo_leido queda null y el error lo da aprobar_evento().
  if not es_lo_leido then raise exception 'Cambió el texto o lo que hace falta mientras lo leías. Leelo otra vez.'; end if;
  perform public.aprobar_evento(p_evento);
end;
$$;
comment on function public.aprobar_evento_leido(uuid, text, text, text) is 'Solo admin: aprueba unas ganas que esperan revisión, solo si su título, su descripción y lo que hace falta son los que se leyeron.';

revoke execute on function public.aprobar_evento_leido(uuid, text, text, text) from public, anon;
grant execute on function public.aprobar_evento_leido(uuid, text, text, text) to authenticated;

create or replace function public.aprobar_evento_leido(p_evento uuid, p_titulo text, p_descripcion text) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.aprobar_evento_leido(p_evento, p_titulo, p_descripcion, null);
end;
$$;
comment on function public.aprobar_evento_leido(uuid, text, text) is 'La de antes: aprueba como si no hiciera falta nada. Si las ganas piden algo, no aprueba.';

revoke execute on function public.aprobar_evento(uuid) from public, anon, authenticated;
