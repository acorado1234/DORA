-- =====================================================================
-- Una comunidad abierta nace con 3 (15 nov 2026, ítem s12-1, parte 1b).
--
-- Mínimos según riesgo (docs/SEGURIDAD.md): la comunidad nace con 3; los
-- encuentros siguen como estaban. Por eso NO se toca public.nace(): el
-- check eventos_minimo_nace la usa para que ningunas ganas bajen de 5.
-- Se agrega public.nace_comunidad() y se reemplazan la vista y la función
-- que cuentan miembros para nacer, con las mismas columnas.
--
-- Solo agrega y reemplaza (create or replace). No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.nace_comunidad() returns integer
  language sql immutable as $$ select 3 $$;
comment on function public.nace_comunidad() is 'Miembros con los que nace una comunidad abierta (igual a NACE en web/src/dominio/catalogos.ts). Los encuentros usan public.nace().';

create or replace view public.comunidades_resumen with (security_invoker = true) as
  select c.id, c.slug, c.nombre, c.tipo, c.subtipo, c.area, c.descripcion, c.color, c.departamento,
         c.verificada, c.creada_por, c.creada,
         (select count(*) from public.miembros m where m.comunidad_id = c.id)::integer as miembros,
         (c.tipo = 'institucion' or (select count(*) from public.miembros m where m.comunidad_id = c.id) >= public.nace_comunidad()) as nacio,
         c.forma_de_entrar
  from public.comunidades c;

-- ¿Se puede entrar con "Unirme"? En abiertas, siempre; en las demás, solo mientras no nace.
create or replace function public.puede_unirse_directo(p_comunidad uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.comunidades c
    where c.id = p_comunidad and (
      c.forma_de_entrar = 'abierta'
      or (c.tipo = 'abierta' and (select count(*) from public.miembros m where m.comunidad_id = c.id) < public.nace_comunidad())
    )
  )
$$;
