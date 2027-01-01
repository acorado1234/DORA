-- =====================================================================
-- Cielo de Guatemala (1 ene 2027, ítem s18-2a): cuánta gente se movió esta
-- semana en DORA, por departamento. Pública (la usa la web, los talleres y
-- las marcas), así que solo da cantidades agregadas.
--
--   · Cuenta solo comunidades abiertas (tipo 'abierta', sin entrada por
--     invitación). Nada de instituciones ni de encuentros para estudiantes.
--   · Un encuentro cuenta si no está cancelado, empezó en los últimos 7 días
--     y tiene al menos una llegada verificada.
--   · Por departamento (comunidades.departamento no nulo):
--       comunidades  cuántas comunidades abiertas tuvieron un encuentro así
--       personas     personas distintas con llegada verificada, sin quien
--                    organiza ese encuentro
--   · Piso de 5: un departamento con menos de 5 personas no sale en la lista,
--     pero sí suma al total.
--   · Fila total con departamento null: el país entero (personas distintas).
--     Si tiene menos de 5 personas, sus cifras salen null.
--   · Nunca nombres de comunidades, ids, lugares ni coordenadas.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.cielo_de_guatemala()
  returns table (
    departamento text,
    comunidades  integer,
    personas     integer
  )
  language sql stable security definer set search_path = '' as $$
  with encuentros as (
    select e.id, e.organizador_id, c.id as comunidad_id, c.departamento
    from public.eventos e
    join public.comunidades c on c.id = e.comunidad_id
    where c.tipo = 'abierta'
      and c.forma_de_entrar <> 'invitacion'
      and c.departamento is not null
      and e.publico <> 'estudiantes'
      and not e.cancelado
      and e.inicia_en >= now() - interval '7 days'
      and e.inicia_en <= now()
  ),
  llegaron as (
    select distinct x.departamento, x.comunidad_id, l.perfil_id
    from encuentros x
    join public.llegadas l on l.evento_id = x.id
    where l.verificada and l.perfil_id <> x.organizador_id
  ),
  por_departamento as (
    select ll.departamento,
           count(distinct ll.comunidad_id)::integer as comunidades,
           count(distinct ll.perfil_id)::integer as personas
    from llegaron ll
    group by ll.departamento
  ),
  total as (
    select count(distinct ll.comunidad_id)::integer as comunidades,
           count(distinct ll.perfil_id)::integer as personas
    from llegaron ll
  )
  select d.departamento, d.comunidades, d.personas
  from por_departamento d
  where d.personas >= 5
  union all
  select null,
         case when t.personas >= 5 then t.comunidades end,
         case when t.personas >= 5 then t.personas end
  from total t;
$$;

comment on function public.cielo_de_guatemala() is 'Cielo de Guatemala (s18-2a): personas que se movieron esta semana (llegada verificada, últimos 7 días) por departamento, solo comunidades abiertas y sin estudiantes. Departamento con menos de 5 personas no sale; fila total (departamento null) con null si son menos de 5. Pública, sin nombres ni ids.';

revoke execute on function public.cielo_de_guatemala() from public;
grant execute on function public.cielo_de_guatemala() to anon, authenticated;
