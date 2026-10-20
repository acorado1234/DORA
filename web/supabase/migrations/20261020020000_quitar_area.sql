-- =====================================================================
-- Segundo tiempo del Issue #1: borra la columna vieja perfiles.area.
-- (El primer tiempo, 20261019230000_varios_intereses, ya copió cada
--  área a la lista "intereses", y el código nuevo ya no lee "area".)
--
-- OJO: solo se borra perfiles.area. Las columnas "area" de comunidades,
-- eventos y pedidos (y sus vistas de resumen) son otra cosa: el tema de
-- cada comunidad, evento o pedido. Esas se quedan.
--
-- SEGURO: antes de borrar, revisa que ningún perfil vaya a perder su
-- interés. Si encuentra uno solo, se detiene y no borra nada.
-- =====================================================================

do $$
declare
  en_riesgo integer;
begin
  select count(*) into en_riesgo
  from public.perfiles
  where area is not null and not (area = any (intereses));

  if en_riesgo > 0 then
    raise exception 'Se detuvo sin borrar nada: % perfil(es) tienen un área que no está en sus intereses.', en_riesgo;
  end if;
end $$;

alter table public.perfiles drop column area;
