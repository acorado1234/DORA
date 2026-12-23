-- =====================================================================
-- Asegurar que un presencial decide 24 h antes (23 dic 2026, ítem s64-1).
--
-- 20261020190000_decision_24h_y_tardios.sql cambió la regla de 48 h a 24 h,
-- pero se iba a correr a mano y no hay registro de que corrió. Si no corrió,
-- la base sigue pidiendo 48 h y armar un presencial para dentro de 24 a 48 h
-- falla para gente real, aunque la pantalla lo deje.
--
-- Esta migración deja la base igual en los dos casos:
--   · quita la restricción de 48 h y la de 24 h si existen (if exists: no
--     falla si no están) y vuelve a poner la de 24 h, con not valid para no
--     revisar las filas que ya existen;
--   · vuelve a definir ultima_inscripcion() igual a la de hoy.
-- validar_inscripcion() no se toca: ya la reemplazaron migraciones nuevas.
--
-- La regla de fuego no cambia: nadie llega a un grupo de menos de su mínimo.
-- No toca datos. Segura en vivo.
-- =====================================================================

alter table public.eventos drop constraint if exists eventos_presencial_cierra_48h;
alter table public.eventos drop constraint if exists eventos_presencial_decide_24h;
alter table public.eventos
  add constraint eventos_presencial_decide_24h check (modalidad <> 'presencial' or cierra_en <= inicia_en - interval '24 hours') not valid;

comment on column public.eventos.cierra_en is 'Hora de la decisión: si no llegó a su mínimo, se apaga. Si llegó, todavía acepta tardíos hasta public.ultima_inscripcion().';

create or replace function public.ultima_inscripcion(p_modalidad text, p_inicia timestamptz) returns timestamptz
  language sql immutable as $$
  select case when p_modalidad = 'presencial' then p_inicia - interval '1 hour' else p_inicia end
$$;
