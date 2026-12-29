-- =====================================================================
-- "Lo que movió tu colegio" (1/2, 28 dic 2026, ítem s74-1).
--
-- Quien administra una comunidad oficial verificada (su gestor verificado, o
-- un admin de DORA) recibe las cifras de un mes (hora de Guatemala):
--   encuentros   encuentros armados de la comunidad que empezaron ese mes
--   llegaron     personas distintas con llegada verificada a esos encuentros
--   volvieron    de ellas, las que llegaron a 2 o más encuentros distintos
--   por_tipo     [{area, encuentros}] solo de las áreas donde llegaron 5 o más
-- No cuenta a quien organiza cada encuentro ni llegadas sin verificar.
--
-- Privacidad: toda cifra que dependa de menos de 5 personas sale null desde
-- aquí. Si llegaron menos de 5, todo sale null (también encuentros y por_tipo),
-- así un mes chico no deja adivinar a nadie. Nunca filas por persona: ni ids,
-- ni nombres, ni fotos. Estudiantes de 13 a 17 solo dentro de los totales.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.resumen_colegio(p_comunidad uuid, p_mes date)
  returns table (
    encuentros integer,
    llegaron   integer,
    volvieron  integer,
    por_tipo   jsonb
  )
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_tipo      text;
  v_desde     timestamptz := (date_trunc('month', p_mes)::timestamp) at time zone 'America/Guatemala';
  v_hasta     timestamptz := ((date_trunc('month', p_mes) + interval '1 month')::timestamp) at time zone 'America/Guatemala';
  v_minimo    constant integer := 5;
begin
  if p_mes is null then raise exception 'Falta el mes.'; end if;
  select c.tipo into v_tipo from public.comunidades c where c.id = p_comunidad;
  if v_tipo is null then raise exception 'Esa comunidad no existe.'; end if;
  if v_tipo <> 'institucion' then raise exception 'Este resumen es solo para comunidades oficiales.'; end if;
  if not public.es_gestor_verificado(p_comunidad) and not public.es_admin() then
    raise exception 'Solo quien administra la comunidad oficial ve este resumen.';
  end if;
  return query
  with armados as (
    select e.id, e.organizador_id, coalesce(nullif(trim(e.area), ''), 'otro') as area
    from public.eventos e
    where e.comunidad_id = p_comunidad and not e.cancelado
      and e.inicia_en >= v_desde and e.inicia_en < v_hasta and public.se_armo(e.id)
  ),
  llegadas_que_cuentan as (
    select distinct l.perfil_id, a.id as evento_id, a.area
    from public.llegadas l join armados a on a.id = l.evento_id
    where l.verificada and l.perfil_id <> a.organizador_id
  ),
  totales as (
    select
      (select count(*) from armados)::integer as n_encuentros,
      (select count(distinct x.perfil_id) from llegadas_que_cuentan x)::integer as n_llegaron,
      (select count(*) from (
         select x.perfil_id from llegadas_que_cuentan x group by x.perfil_id having count(distinct x.evento_id) >= 2
       ) v)::integer as n_volvieron
  ),
  areas as (
    select a.area, count(*)::integer as n_encuentros,
      (select count(distinct x.perfil_id) from llegadas_que_cuentan x where x.area = a.area)::integer as n_personas
    from armados a group by a.area
  )
  select
    case when t.n_llegaron >= v_minimo then t.n_encuentros end,
    case when t.n_llegaron >= v_minimo then t.n_llegaron end,
    case when t.n_llegaron >= v_minimo and t.n_volvieron >= v_minimo then t.n_volvieron end,
    case when t.n_llegaron >= v_minimo then coalesce(
      (select jsonb_agg(jsonb_build_object('area', ar.area, 'encuentros', ar.n_encuentros) order by ar.n_encuentros desc, ar.area)
       from areas ar where ar.n_personas >= v_minimo),
      '[]'::jsonb)
    end
  from totales t;
end;
$$;

comment on function public.resumen_colegio(uuid, date) is 'Lo que movió tu colegio (s74-1): encuentros armados, llegaron, volvieron y por área en un mes. Solo el gestor verificado de la comunidad oficial o un admin. Toda cifra bajo 5 personas sale null. Nada por persona.';

revoke execute on function public.resumen_colegio(uuid, date) from public, anon;
grant execute on function public.resumen_colegio(uuid, date) to authenticated;
