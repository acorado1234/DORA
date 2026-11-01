-- =====================================================================
-- Quién ve quién va (1 nov 2026, revisión de seguridad).
--
-- Antes, cualquier persona con sesión podía leer TODAS las inscripciones
-- directo de la base (la clave pública viaja en el navegador): con eso se
-- sabía a qué ganas va cada quien, dónde y a qué hora. Es justo lo que
-- buscaría alguien para seguir a una persona.
--
-- Ahora:
--   · Cada quien ve siempre sus propias inscripciones.
--   · Quién va a unas ganas lo ven solo quienes ya van a esas mismas ganas,
--     quien las organiza y un admin.
--   · Antes de sumarse, solo el número (eventos_resumen.inscritos, que sale
--     de cupos_ocupados y no cambia).
--   · "Primera vez" ya no cruza inscripciones ajenas desde la app: lo
--     calcula la base con primeras_veces(evento), solo para quien ya ve a
--     los inscritos de esas ganas.
--
-- Solo reemplaza una política y agrega dos funciones. No toca datos.
-- Segura en vivo.
-- =====================================================================

-- ¿Puede esta persona ver quién va a estas ganas?
create or replace function public.puede_ver_inscritos(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.esta_inscrito(p_evento) or public.es_organizador(p_evento) or public.es_admin()
$$;

revoke execute on function public.puede_ver_inscritos(uuid) from public, anon;
grant execute on function public.puede_ver_inscritos(uuid) to authenticated;

drop policy inscripciones_ver on public.inscripciones;
create policy inscripciones_ver on public.inscripciones for select to authenticated using (
  perfil_id = (select auth.uid()) or public.puede_ver_inscritos(evento_id)
);

-- "Primera vez": de quienes van a estas ganas (sin contar a quien organiza),
-- quiénes nunca se sumaron a unas ganas anteriores de la misma comunidad.
-- Vacío si las ganas no son de una comunidad o si quien pregunta no ve a los inscritos.
create or replace function public.primeras_veces(p_evento uuid) returns setof uuid
  language sql stable security definer set search_path = '' as $$
  select i.perfil_id
  from public.inscripciones i
  join public.eventos e on e.id = i.evento_id
  where i.evento_id = p_evento
    and public.puede_ver_inscritos(p_evento)
    and e.comunidad_id is not null
    and i.perfil_id <> e.organizador_id
    and not exists (
      select 1
      from public.inscripciones antes
      join public.eventos a on a.id = antes.evento_id
      where antes.perfil_id = i.perfil_id
        and a.comunidad_id = e.comunidad_id
        and not a.cancelado
        and a.inicia_en < e.inicia_en
    )
$$;

revoke execute on function public.primeras_veces(uuid) from public, anon;
grant execute on function public.primeras_veces(uuid) to authenticated;
