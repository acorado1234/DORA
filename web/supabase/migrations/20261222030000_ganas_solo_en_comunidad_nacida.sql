-- =====================================================================
-- SOLO UNA COMUNIDAD QUE YA NACIÓ ARMA GANAS, también desde la base
-- (21 dic 2026, ítem s62-1).
--
-- Antes: que una comunidad abierta tuviera 3 miembros antes de armar ganas
-- lo cuidaba solo la app (crearEventoAccion). Quien le hablara directo a la
-- base con su sesión podía saltárselo.
--
--   · Disparador eventos_solo_comunidad_nacida, antes de insertar en eventos:
--     si la comunidad es 'abierta' y tiene menos de nace_comunidad() miembros,
--     falla con un mensaje amable que dice cuántas faltan.
--   · Instituciones y ganas sin comunidad quedan como estaban.
--   · Solo mira al crear: una comunidad que baje de 3 después no pierde sus
--     ganas, y editarlas sigue igual.
--
-- Solo agrega una función de disparador y el disparador. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.ganas_solo_en_comunidad_nacida() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_faltan integer;
begin
  if new.comunidad_id is null then
    return new;
  end if;
  select public.nace_comunidad() - (select count(*) from public.miembros m where m.comunidad_id = c.id)::integer
    into v_faltan
    from public.comunidades c
    where c.id = new.comunidad_id and c.tipo = 'abierta';
  if v_faltan = 1 then
    raise exception 'A esta comunidad le falta 1 para nacer. Invitá y armamos.';
  elsif v_faltan > 1 then
    raise exception 'A esta comunidad le faltan % para nacer. Invitá y armamos.', v_faltan;
  end if;
  return new;
end
$$;

create trigger eventos_solo_comunidad_nacida
  before insert on public.eventos
  for each row execute function public.ganas_solo_en_comunidad_nacida();
