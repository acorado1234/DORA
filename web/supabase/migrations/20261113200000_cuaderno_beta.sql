-- =====================================================================
-- Cuaderno de la beta (13 nov 2026, ítem s10-2).
--
-- Para el equipo de DORA: en qué paso se cae la gente nueva, sin ver quién.
-- Las tablas de llegadas, "¿Todo bien?" y perfiles no las lee un admin por RLS
-- (y así siguen), por eso el conteo va en una función que primero revisa que
-- quien pregunta sea admin y después devuelve SOLO cantidades: ni ids ni nombres.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.cuaderno_beta()
  returns table (
    con_cuenta       integer,  -- personas con cuenta
    con_perfil       integer,  -- terminaron su perfil
    en_ganas         integer,  -- se sumaron a unas ganas o tiraron las suyas
    en_ganas_armadas integer,  -- estuvieron en unas ganas que llegaron a su mínimo
    llegaron         integer,  -- marcaron "Ya llegué" al menos una vez
    contestaron      integer,  -- contestaron "¿Todo bien?" al menos una vez
    volvieron        integer   -- llegaron a 2 o más encuentros
  )
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin ve el cuaderno de la beta.'; end if;
  return query
  with en_ganas as (
    select i.perfil_id, i.evento_id from public.inscripciones i
    union
    select e.organizador_id, e.id from public.eventos e
  ),
  armadas as (
    select e.id from public.eventos e
    where not e.cancelado and public.cupos_ocupados(e.id) >= e.minimo
  )
  select
    (select count(*) from auth.users)::integer,
    (select count(*) from public.perfiles)::integer,
    (select count(distinct g.perfil_id) from en_ganas g)::integer,
    (select count(distinct g.perfil_id) from en_ganas g join armadas a on a.id = g.evento_id)::integer,
    (select count(distinct l.perfil_id) from public.llegadas l)::integer,
    (select count(distinct t.perfil_id) from public.todo_bien t)::integer,
    (select count(*) from (select l.perfil_id from public.llegadas l group by l.perfil_id having count(*) >= 2) v)::integer;
end;
$$;

comment on function public.cuaderno_beta() is 'Cuaderno de la beta: 7 cantidades del camino de una persona nueva. Solo admins. Nada por persona.';

revoke execute on function public.cuaderno_beta() from public, anon;
grant execute on function public.cuaderno_beta() to authenticated;
