-- NÚMEROS DEL PERFIL (s17-1): cifras que dan confianza ("ha ido a 15 encuentros").
--
-- numeros_de_perfil(perfil) cuenta, solo con llegadas VERIFICADAS por el
-- teléfono y en encuentros no cancelados:
--   · encuentros a los que llegó,
--   · comunidades distintas de esos encuentros,
--   · personas distintas que también llegaron verificadas a esos encuentros,
--   · semanas de Guatemala en que salió (no tienen que ser seguidas: nunca racha).
-- Una cifra menor que 3 sale null para todos (igual que dominio/numeros-perfil.ts):
-- así nada chico se filtra. Sin sesión no devuelve nada.
-- Estudiantes (13 a 17): hoy todo perfil confirmó 18+ (confirmo_mayoria_en),
-- así que no hay perfiles de estudiante; cuando existan, aquí se le devuelve
-- nada a quien no sea esa persona (docs/SEGURIDAD.md).
-- Solo agrega una función. No toca datos.

create or replace function public.numeros_de_perfil(p_perfil uuid)
  returns table (encuentros int, comunidades int, personas int, semanas_con_salida int)
  language sql stable security definer set search_path = '' as $$
  with mias as (
    select e.id, e.comunidad_id, e.inicia_en
      from public.llegadas l
      join public.eventos e on e.id = l.evento_id
     where l.perfil_id = p_perfil and l.verificada and not e.cancelado
  ),
  cuentas as (
    select
      (select count(*) from mias)::int as encuentros,
      (select count(distinct comunidad_id) from mias)::int as comunidades,
      (select count(distinct o.perfil_id) from public.llegadas o
         where o.evento_id in (select id from mias) and o.verificada and o.perfil_id <> p_perfil)::int as personas,
      (select count(distinct date_trunc('week', (inicia_en at time zone 'UTC') - interval '6 hours')) from mias)::int as semanas
  )
  select
    case when encuentros >= 3 then encuentros end,
    case when comunidades >= 3 then comunidades end,
    case when personas >= 3 then personas end,
    case when semanas >= 3 then semanas end
  from cuentas
  where (select auth.uid()) is not null;
$$;

revoke execute on function public.numeros_de_perfil(uuid) from public, anon;
grant execute on function public.numeros_de_perfil(uuid) to authenticated;
