-- =====================================================================
-- Del 1.º al 2.º (1 ene 2027, ítem s79-1): para el Cuaderno de la beta,
-- cuántas personas pasan de su primer encuentro al segundo. Así sabemos si
-- "Tu segunda vez" y "Hace un mes" sirven.
--
--   · Solo responde a un admin (la misma comprobación que cuaderno_beta);
--     a cualquier otro, error. Anon no puede llamarla.
--   · Una sola fila, solo cantidades:
--       primeras_llegadas  personas cuya primera llegada verificada (a un
--                          encuentro no cancelado) fue hace 21 días o más
--       con_segunda        de esas, cuántas llegaron (verificada, no
--                          cancelado) a otro encuentro dentro de los 21
--                          días siguientes al primero
--       tarjetas_segunda_vez_cerradas / tarjetas_hace_un_mes_cerradas
--                          cuántas veces cerraron cada tarjeta con la X
--   · La fecha de una llegada es el inicio de su encuentro (inicia_en).
--   · Cada cifra menor que 3 sale null: la base esconde, no la pantalla.
--   · Nunca ids, nombres ni fechas por persona.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.cuaderno_segunda_vez()
  returns table (
    primeras_llegadas             integer,
    con_segunda                   integer,
    tarjetas_segunda_vez_cerradas integer,
    tarjetas_hace_un_mes_cerradas integer
  )
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin ve el cuaderno de la beta.'; end if;
  return query
  with llegadas_validas as (
    select l.perfil_id, l.evento_id, e.inicia_en
    from public.llegadas l
    join public.eventos e on e.id = l.evento_id
    where l.verificada and not e.cancelado
  ),
  primeras as (
    select distinct on (v.perfil_id) v.perfil_id, v.evento_id, v.inicia_en
    from llegadas_validas v
    order by v.perfil_id, v.inicia_en, v.evento_id
  ),
  maduras as (
    select p.* from primeras p where p.inicia_en <= now() - interval '21 days'
  ),
  conteos as (
    select
      (select count(*) from maduras)::integer as primeras,
      (select count(*) from maduras m
        where exists (
          select 1 from llegadas_validas v
          where v.perfil_id = m.perfil_id and v.evento_id <> m.evento_id
            and v.inicia_en >= m.inicia_en and v.inicia_en <= m.inicia_en + interval '21 days'
        ))::integer as segunda,
      (select count(*) from public.tarjetas_cerradas t where t.tipo = 'segunda_vez')::integer as cerradas_segunda,
      (select count(*) from public.tarjetas_cerradas t where t.tipo = 'hace_un_mes')::integer as cerradas_mes
  )
  select
    case when c.primeras >= 3 then c.primeras end,
    case when c.segunda >= 3 then c.segunda end,
    case when c.cerradas_segunda >= 3 then c.cerradas_segunda end,
    case when c.cerradas_mes >= 3 then c.cerradas_mes end
  from conteos c;
end;
$$;

comment on function public.cuaderno_segunda_vez() is 'Del 1.º al 2.º (s79-1): cuántos pasan de su primer encuentro a un segundo en 21 días, y cuántas veces cerraron "Tu segunda vez" y "Hace un mes". Solo admins. Cifras bajo 3 salen null. Nada por persona.';

revoke execute on function public.cuaderno_segunda_vez() from public, anon;
grant execute on function public.cuaderno_segunda_vez() to authenticated;
