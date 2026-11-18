-- =====================================================================
-- Panel de la comunidad (19 nov 2026, ítem s13-2).
--
-- Quien creó una comunidad abierta ve su convocatoria real en los últimos
-- 90 días: cuántas personas se apuntaron a sus ganas, cuántas llegaron
-- (llegada verificada por el teléfono) y cuántas volvieron (2 o más llegadas).
-- Cifras que no se inflan: no cuenta a quien organiza cada ganas, ni cuentas
-- de menos de 7 días, ni llegadas sin verificar.
--
-- Las inscripciones y llegadas de otros no se leen por RLS (y así siguen), por
-- eso va en una función que primero revisa quién pregunta y devuelve SOLO
-- 3 cantidades: ni ids ni nombres. Nunca en comunidades de institución.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.panel_de_comunidad(p_comunidad uuid)
  returns table (
    apuntados integer,  -- personas distintas que se apuntaron a sus ganas
    llegaron  integer,  -- personas distintas con al menos una llegada verificada
    volvieron integer   -- personas con 2 o más llegadas verificadas
  )
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_tipo       text;
  v_creada_por uuid;
begin
  select c.tipo, c.creada_por into v_tipo, v_creada_por from public.comunidades c where c.id = p_comunidad;
  if v_tipo is null then raise exception 'Esa comunidad no existe.'; end if;
  if v_tipo <> 'abierta' then raise exception 'Una comunidad de institución no lleva panel.'; end if;
  if v_creada_por is distinct from (select auth.uid()) and not public.es_admin() then
    raise exception 'Solo quien creó la comunidad ve su panel.';
  end if;
  return query
  with ganas_de_ahi as (
    select e.id, e.organizador_id from public.eventos e
    where e.comunidad_id = p_comunidad and not e.cancelado and e.inicia_en >= now() - interval '90 days'
  ),
  cuentas_que_cuentan as (
    select p.id from public.perfiles p where p.creado <= now() - interval '7 days'
  ),
  se_apuntaron as (
    select distinct i.perfil_id from public.inscripciones i join ganas_de_ahi g on g.id = i.evento_id
    where i.perfil_id <> g.organizador_id and i.perfil_id in (select q.id from cuentas_que_cuentan q)
  ),
  llegaron_ahi as (
    select l.perfil_id from public.llegadas l join ganas_de_ahi g on g.id = l.evento_id
    where l.verificada and l.perfil_id <> g.organizador_id and l.perfil_id in (select q.id from cuentas_que_cuentan q)
  )
  select
    (select count(*) from se_apuntaron)::integer,
    (select count(distinct x.perfil_id) from llegaron_ahi x)::integer,
    (select count(*) from (select x.perfil_id from llegaron_ahi x group by x.perfil_id having count(*) >= 2) v)::integer;
end;
$$;

comment on function public.panel_de_comunidad(uuid) is 'Panel de una comunidad abierta: se apuntaron, llegaron (verificado) y volvieron en 90 días. Solo quien la creó o un admin. Nada por persona.';

revoke execute on function public.panel_de_comunidad(uuid) from public, anon;
grant execute on function public.panel_de_comunidad(uuid) to authenticated;
