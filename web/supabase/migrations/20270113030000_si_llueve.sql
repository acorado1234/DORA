-- =====================================================================
-- "SI LLUEVE" (1/2) · lugares techados y plan B declarado (2 ene 2027,
-- ítem s52-1).
--
-- En temporada de lluvia un encuentro en un parque se cae. Quien arma unas
-- ganas en un lugar al aire libre podrá dejar dicho, al crearlas, a qué lugar
-- techado se pasan si llueve. Aquí va solo la base; la pantalla es s52-2.
--
--   · lugares.techado: false por defecto. Solo un admin lo cambia (permiso
--     por columna + la política lugares_editar, que ya es solo de admins).
--   · eventos.plan_b_lugar_id: null por defecto. Se declara al crear (solo
--     permiso de insert; cambiar al plan B será una función en s52-2).
--   · Regla (trigger eventos_plan_b): un plan B tiene que ser un lugar del
--     catálogo (activo y aprobado), techado, de la misma zona que el lugar
--     del encuentro y distinto de él. Solo en presenciales.
--
-- Regla espejo: web/src/dominio/si-llueve.ts (puedeSerPlanB, mismaZona).
-- Solo agrega. No toca datos. Segura en vivo.
-- =====================================================================

alter table public.lugares add column techado boolean not null default false;
comment on column public.lugares.techado is 'true si el lugar tiene techo: sirve de plan B "Si llueve". Solo un admin lo cambia.';

grant select (techado), update (techado) on public.lugares to authenticated;

-- Sin "references" a propósito: una segunda llave de eventos a lugares deja ambiguo el
-- eventos(..., lugares(...)) que la app ya usa y lo rompe en vivo. El trigger de abajo revisa
-- que el lugar exista (y los lugares nunca se borran: se apagan).
alter table public.eventos add column plan_b_lugar_id uuid;
comment on column public.eventos.plan_b_lugar_id is 'Si llueve (s52-1): id del lugar techado de la misma zona al que se pasan. Se declara al crear. Lo revisa el trigger eventos_plan_b (sin llave foránea para no duplicar la relación con lugares).';

grant insert (plan_b_lugar_id) on public.eventos to authenticated;

-- La zona se compara sin mayúsculas ni espacios de más ("Zona 1" = " zona  1").
create or replace function public.zona_comparable(p_zona text) returns text
  language sql immutable set search_path = '' as $$
  select nullif(lower(regexp_replace(btrim(coalesce(p_zona, '')), '\s+', ' ', 'g')), '')
$$;

create or replace function public.revisar_plan_b() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  principal public.lugares%rowtype;
  plan_b    public.lugares%rowtype;
begin
  if new.plan_b_lugar_id is null then
    return new;
  end if;
  if new.modalidad <> 'presencial' or new.lugar_id is null then
    raise exception 'Solo un presencial lleva plan B si llueve.';
  end if;
  if new.plan_b_lugar_id = new.lugar_id then
    raise exception 'El plan B tiene que ser otro lugar.';
  end if;
  select * into principal from public.lugares where id = new.lugar_id;
  select * into plan_b from public.lugares where id = new.plan_b_lugar_id;
  if plan_b.id is null or not plan_b.activo or plan_b.estado <> 'aprobado' then
    raise exception 'El plan B tiene que estar en el catálogo de lugares.';
  end if;
  if not plan_b.techado then
    raise exception 'El plan B tiene que ser un lugar techado.';
  end if;
  if public.zona_comparable(plan_b.zona) is null
     or public.zona_comparable(plan_b.zona) is distinct from public.zona_comparable(principal.zona) then
    raise exception 'El plan B tiene que quedar en la misma zona.';
  end if;
  return new;
end
$$;

create trigger eventos_plan_b
  before insert or update of plan_b_lugar_id, lugar_id, modalidad on public.eventos
  for each row execute function public.revisar_plan_b();
