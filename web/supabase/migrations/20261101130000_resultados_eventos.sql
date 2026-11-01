-- =====================================================================
-- Resultados de cada encuentro (1 nov 2026, ítem c03).
--
-- La base de los "cálculos detrás" (tipo Waze): de cada encuentro en persona
-- que ya empezó, si se armó, cuántos se sumaron, cuántos llegaron y cuántos
-- llegaron verificados por el teléfono. Solo números por encuentro: nada por
-- persona. La ven admins (todos) y quien organiza (solo los suyos).
--
-- Solo agrega una vista. No toca datos. Segura en vivo.
-- =====================================================================

create view public.resultados_eventos with (security_invoker = true) as
  select e.id as evento_id,
         e.titulo,
         e.inicia_en,
         e.comunidad_id,
         e.minimo,
         public.cupos_ocupados(e.id) >= e.minimo as se_armo,
         public.cupos_ocupados(e.id) as sumados,
         (select count(*) from public.llegadas l where l.evento_id = e.id)::integer as llegaron,
         (select count(*) from public.llegadas l where l.evento_id = e.id and l.verificada)::integer as llegaron_verificados
  from public.eventos e
  where e.modalidad = 'presencial'
    and not e.cancelado
    and e.revision in ('no_requiere','aprobada')
    and e.inicia_en <= now()
    and (public.es_admin() or e.organizador_id = (select auth.uid()));

comment on view public.resultados_eventos is 'Resultados por encuentro (se armó, sumados, llegaron, verificados). Solo admins y quien organiza. Nada por persona.';

revoke all on public.resultados_eventos from anon, authenticated;
grant select on public.resultados_eventos to authenticated;
