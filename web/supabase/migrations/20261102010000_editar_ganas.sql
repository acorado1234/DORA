-- =====================================================================
-- Editar unas ganas (2 nov 2026, ítem s5-1, cierra b06).
--
-- Quien organiza cambia el nombre y la descripción desde la página de sus
-- ganas (eso ya lo dejaba la base: columnas titulo y descripcion). Lo que
-- NO se edita después de tirarlas: el día, la hora, la duración y el
-- lugar. Quien se sumó dijo sí a eso; la fecha se mueve con "Probemos otro
-- día" (unas ganas nuevas) y el mínimo nunca tuvo permiso de cambio.
--
-- Solo quita permisos de columna que la app no usa. No toca datos ni
-- tablas. Segura en vivo.
-- =====================================================================

revoke update (inicia_en, cierra_en, duracion_min, lugar, lugar_id) on public.eventos from authenticated;
