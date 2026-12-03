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
-- Solo agrega una columna con su check. No toca datos. Segura en vivo.
-- =====================================================================

alter table public.eventos add column costo text check (costo in ('gratis', 'poco', 'medio'));
comment on column public.eventos.costo is '¿Cuánto gasto?: gratis, poco (hasta Q50) o medio (Q50 a Q150). Solo informa; null en ganas viejas.';
grant insert (costo) on public.eventos to authenticated;
