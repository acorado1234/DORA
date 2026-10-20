-- =====================================================================
-- Issue #1: una persona puede tener VARIOS intereses (de 1 a 5).
-- Antes: perfiles.area (un solo texto). Ahora: perfiles.intereses (lista).
-- Los perfiles que ya existen conservan su interés: se copia a la lista.
--
-- Se hace en dos tiempos para que la app en vivo nunca se rompa:
--   1) ESTA migración agrega `intereses` y deja `area` (ya opcional), así el
--      código viejo sigue leyendo mientras se publica el nuevo.
--   2) Una migración posterior borra `area`, cuando el código nuevo ya esté en vivo.
-- =====================================================================

alter table public.perfiles add column intereses text[] not null default '{}';

update public.perfiles set intereses = array[area] where area is not null;

alter table public.perfiles alter column intereses drop default;

alter table public.perfiles
  add constraint perfiles_intereses_cantidad check (cardinality(intereses) between 1 and 5),
  add constraint perfiles_intereses_validos check (intereses <@ array[
    'matematica','lenguaje','sociales','naturales','fisica','quimica','biologia','ingles',
    'tecnologia','arte','musica','baile','lectura','deporte','emprende','comunidad'
  ]::text[]);

comment on column public.perfiles.intereses is 'Ids de AREAS (web/src/dominio/catalogos.ts). De 1 a 5, sin repetir.';

-- La columna vieja queda opcional mientras convive el código viejo; se borra después.
alter table public.perfiles alter column area drop not null;
comment on column public.perfiles.area is 'OBSOLETA: reemplazada por intereses. Se borra en una migración posterior.';

grant insert (intereses), update (intereses) on public.perfiles to authenticated;
