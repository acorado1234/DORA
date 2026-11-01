-- =====================================================================
-- "Ya llegué" verificado por el teléfono (1 nov 2026, ítem c02).
--
-- El teléfono compara su ubicación con la del LUGAR (radio de 150 m) y a la
-- base solo sube verificada = sí/no. Nunca se manda ni se guarda dónde está
-- una persona (docs/SEGURIDAD.md, sección Ubicación). Esta migración solo
-- deja que quien marca su llegada mande ese sí/no.
--
-- Solo cambia un permiso. No toca datos. Segura en vivo.
-- =====================================================================

grant insert (evento_id, verificada) on public.llegadas to authenticated;
