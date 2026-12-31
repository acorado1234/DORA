-- =====================================================================
-- TU SEGUNDA VEZ (1/2) · la base (31 dic 2026, ítem s78-1).
--
-- El salto más difícil es del primer encuentro al segundo. A quien ya fue una
-- vez le mostramos hasta 3 ganas cerca donde ya van personas con las que
-- coincidió, solo en cifras (nunca quiénes).
--
--   · ganas_para_tu_segunda_vez(): vacío si quien pregunta no tiene EXACTAMENTE
--     1 llegada verificada, de un encuentro de hace 3 a 14 días, o si ya está
--     apuntado a unas ganas futuras. Si cumple: hasta 3 ganas abiertas
--     (no canceladas, sin cerrar, con cupo), presenciales en un lugar activo del
--     catálogo, de la misma comunidad o del mismo interés que su primer
--     encuentro, que esa persona pueda ver hoy (publicadas, comunidad abierta y
--     no por invitación, o una de la que es miembro; sin bloqueos con quien
--     organiza). Por cada una: evento_id, titulo, inicia_en, lugar, apuntados y
--     conocidos (apuntados que tuvieron llegada verificada en su primer
--     encuentro; null si son menos de 2, la misma regla que
--     dominio/segunda-vez.ts CONOCIDOS_MINIMOS). Orden: más conocidos, luego la
--     más cercana en fecha.
--
-- Los mínimos, el catálogo y la revisión del primer presencial no cambian: la
-- persona se apunta con la misma acción de siempre.
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.ganas_para_tu_segunda_vez()
  returns table (evento_id uuid, titulo text, inicia_en timestamptz, lugar text, apuntados integer, conocidos integer)
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_yo uuid := (select auth.uid());
  v_primero public.eventos%rowtype;
  v_interes text;
begin
  if v_yo is null then return; end if;
  if (select count(*) from public.llegadas l where l.perfil_id = v_yo and l.verificada) <> 1 then return; end if;

  select e.* into v_primero
  from public.llegadas l join public.eventos e on e.id = l.evento_id
  where l.perfil_id = v_yo and l.verificada;
  if v_primero.inicia_en > now() - interval '3 days' or v_primero.inicia_en < now() - interval '14 days' then return; end if;

  v_interes := coalesce(v_primero.area, (select c.area from public.comunidades c where c.id = v_primero.comunidad_id));

  if exists (
    select 1 from public.inscripciones i join public.eventos e on e.id = i.evento_id
    where i.perfil_id = v_yo and not e.cancelado and e.inicia_en > now()
  ) then return; end if;

  return query
  with candidatas as (
    select e.id, e.titulo, e.inicia_en, lu.nombre as lugar, e.maximo,
      (select count(*)::integer from public.inscripciones i where i.evento_id = e.id) as apuntados,
      (select coalesce(sum(i.cupos), 0)::integer from public.inscripciones i where i.evento_id = e.id) as ocupados,
      (select count(*)::integer from public.inscripciones i
        join public.llegadas l on l.perfil_id = i.perfil_id and l.evento_id = v_primero.id and l.verificada
        where i.evento_id = e.id and i.perfil_id <> v_yo) as en_comun
    from public.eventos e
    join public.lugares lu on lu.id = e.lugar_id and lu.activo
    left join public.comunidades c on c.id = e.comunidad_id
    where e.id <> v_primero.id
      and not e.cancelado
      and e.modalidad = 'presencial'
      and e.cierra_en > now()
      and e.revision in ('no_requiere', 'aprobada')
      and e.organizador_id <> v_yo
      and (e.comunidad_id = v_primero.comunidad_id or coalesce(e.area, c.area) = v_interes)
      and (c.id is null or public.es_miembro(c.id) or (c.tipo = 'abierta' and c.forma_de_entrar <> 'invitacion'))
      and (e.publico <> 'estudiantes' or public.es_miembro(e.comunidad_id))
      and not public.hay_bloqueo(v_yo, e.organizador_id)
  )
  select k.id, k.titulo, k.inicia_en, k.lugar, k.apuntados,
         case when k.en_comun >= 2 then k.en_comun end
  from candidatas k
  where k.maximo is null or k.ocupados < k.maximo
  order by k.en_comun desc, k.inicia_en asc
  limit 3;
end
$$;
comment on function public.ganas_para_tu_segunda_vez() is 'Tu segunda vez (s78-1): a quien tiene exactamente 1 llegada verificada de hace 3 a 14 días y no está apuntado a nada futuro, hasta 3 ganas abiertas en el catálogo de su comunidad o interés, con cuántos van y cuántos ya coincidieron con esa persona (null bajo 2). Nunca ids ni nombres de personas.';
revoke execute on function public.ganas_para_tu_segunda_vez() from public, anon;
grant execute on function public.ganas_para_tu_segunda_vez() to authenticated;
