-- =====================================================================
-- "Recién llegué" (2/2) · s68-2, 24 dic 2026.
--
-- Quien entra por /recien-llegue queda anotado como 'recien_llegue' en
-- origen_de_perfil, para que el Cuaderno de la beta cuente cuántas crean
-- su perfil, se suman y llegan (llegaron_por() ya lo calcula).
--
-- Solo amplía la lista del check de llego_de: pone la nueva (con todo lo
-- de antes más 'recien_llegue') y quita la vieja. 'not valid' para no
-- revisar filas: todas las que hay ya cumplen la lista vieja, que está
-- dentro de la nueva. No toca datos. Segura en vivo.
-- =====================================================================

alter table public.origen_de_perfil
  add constraint origen_de_perfil_llego_de_lista
  check (llego_de in ('tiktok', 'instagram', 'whatsapp', 'otro', 'recien_llegue')) not valid;

alter table public.origen_de_perfil drop constraint if exists origen_de_perfil_llego_de_check;
