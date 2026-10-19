-- =====================================================================
-- Issue #1: una persona puede tener VARIOS intereses (de 1 a 5).
-- Antes: perfiles.area (un solo texto). Ahora: perfiles.intereses (lista).
-- Los perfiles que ya existen conservan su interés: se copia a la lista.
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

-- La columna vieja se va (sus permisos por columna se van con ella).
alter table public.perfiles drop column area;

grant insert (intereses), update (intereses) on public.perfiles to authenticated;
