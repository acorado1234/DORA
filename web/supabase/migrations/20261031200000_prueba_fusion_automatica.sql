-- =====================================================================
-- Prueba de punta a punta de la fusión automática (31 oct 2026).
--
-- Es la primera migración que corre sola desde GitHub. Solo le pone una
-- descripción al esquema interno dora_ci: no crea tablas, no toca datos
-- de la app y se puede correr en vivo. Si queda anotada en
-- dora_ci.migraciones, el camino completo funciona.
-- =====================================================================

comment on schema dora_ci is 'Registro interno de la fusión automática (docs/FUSION.md). La app no lo ve.';
