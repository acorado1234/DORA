-- =====================================================================
-- Hitos celebrados (1b, 29 dic 2026, ítem s72-1b).
--
-- hito_de_comunidad(p_comunidad) devuelve SOLO el escalón más alto que la
-- comunidad ya alcanzó (10, 25, 50, 100 o 250 personas distintas con llegada
-- verificada en toda su historia), o null bajo 10. Así cualquier miembro ve
-- "Esta comunidad ya movió 25 personas" sin conocer el número exacto.
-- Los escalones son los de dominio/hitos.ts (ESCALONES_COMUNIDAD).
--
-- Cuentan solo llegadas verificadas a encuentros no cancelados de la
-- comunidad, sin quien organiza cada encuentro. Solo miembros (o un admin);
-- para cualquier otra persona, null. Nunca ids, nombres ni fotos.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.hito_de_comunidad(p_comunidad uuid)
  returns integer
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_personas integer;
begin
  if not public.es_miembro(p_comunidad) and not public.es_admin() then
    return null;
  end if;
  select count(distinct l.perfil_id)::integer into v_personas
  from public.llegadas l
  join public.eventos e on e.id = l.evento_id
  where e.comunidad_id = p_comunidad and not e.cancelado
    and l.verificada and l.perfil_id <> e.organizador_id;
  return (
    select max(escalon) from unnest(array[10, 25, 50, 100, 250]) as escalon
    where v_personas >= escalon
  );
end;
$$;

comment on function public.hito_de_comunidad(uuid) is 'Hitos celebrados (s72-1b): el escalón (10/25/50/100/250) de personas distintas con llegada verificada en la historia de la comunidad, o null. Solo miembros o admin. Nunca el número exacto ni datos de personas.';

revoke execute on function public.hito_de_comunidad(uuid) from public, anon;
grant execute on function public.hito_de_comunidad(uuid) to authenticated;
