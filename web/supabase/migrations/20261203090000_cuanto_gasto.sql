-- =====================================================================
-- "¿Cuánto gasto?" (3 dic 2026, ítem s34-1).
--
-- Quien arma unas ganas dice cuánto se gasta más o menos: gratis, poco
-- (hasta Q50) o medio (Q50 a Q150). DORA no cobra: solo informa.
--   · Solo esos 3 valores. Las ganas viejas quedan sin costo (null).
--   · Se pone al crear las ganas y nadie lo cambia después (ni quien
--     organiza): si alguien miente, "Reportar" ya existe.
--   · Que sea obligatorio lo exige la app (dominio/costo.ts). La base no
--     lo exige todavía para no trabar a quien arma ganas en los minutos
--     entre este SQL y la app nueva.
--
-- Solo agrega una columna con su check y la suma al final de
-- eventos_resumen. No toca datos. Segura en vivo.
-- =====================================================================

alter table public.eventos add column costo text check (costo in ('gratis', 'poco', 'medio'));
comment on column public.eventos.costo is '¿Cuánto gasto?: gratis, poco (hasta Q50) o medio (Q50 a Q150). Solo informa; null en ganas viejas.';
grant insert (costo) on public.eventos to authenticated;

-- La vista que lee la app suma el costo al final (las columnas de antes no cambian).
create or replace view public.eventos_resumen with (security_invoker = true) as
  select e.id, e.comunidad_id, e.organizador_id, e.titulo, e.descripcion, e.area, e.modalidad, e.lugar,
         e.publico, e.edad_minima, e.inicia_en, e.duracion_min, e.cierra_en, e.minimo, e.maximo,
         e.cancelado, e.creado,
         public.cupos_ocupados(e.id) as inscritos,
         e.lugar_id, e.revision, e.proposito,
         public.minimo_efectivo(e.id) as minimo_efectivo,
         e.costo
  from public.eventos e;
