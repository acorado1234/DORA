-- =====================================================================
-- Rechazar un lugar nuevo junto con sus ganas (31 oct 2026, ítem a20261024lugar-2).
--
-- Cuando unas ganas traen un lugar del mapa en revisión, quien revisa
-- decide las dos cosas a la vez: aprobar_evento aprueba ganas y lugar
-- (migración 20261101010000); rechazar_lugar rechaza el lugar, esas ganas
-- y cualquier otra que esperaba en ese mismo lugar. Un lugar rechazado no
-- se puede volver a proponer ni usar.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.rechazar_lugar(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  su_lugar uuid;
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa lugares.'; end if;
  update public.eventos set revision = 'rechazada' where id = p_evento and revision = 'pendiente'
    returning lugar_id into su_lugar;
  if not found then raise exception 'Ese evento no está esperando revisión.'; end if;
  update public.lugares set estado = 'rechazado' where id = su_lugar and estado = 'en_revision';
  if not found then raise exception 'Ese lugar ya está en el catálogo: rechazá solo las ganas.'; end if;
  update public.eventos set revision = 'rechazada' where lugar_id = su_lugar and revision = 'pendiente';
end $$;

revoke execute on function public.rechazar_lugar(uuid) from public, anon;
grant execute on function public.rechazar_lugar(uuid) to authenticated;
