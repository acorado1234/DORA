-- =====================================================================
-- "Si algo no estuvo bien" (1/2) (23 dic 2026, ítem s67-1).
--
-- Refuerza la 3.ª regla de fuego, no la cambia: si alguien que llegó a un
-- presencial de una persona dijo "Algo no estuvo bien", el siguiente
-- presencial que esa persona arme nace con revisión 'pendiente' y lo mira
-- una persona de DORA, aunque ya tenga uno aprobado.
--   · Cuenta solo el reporte de quien tenía "Ya llegué" en ese presencial
--     (y que no sea quien organiza). "Todo bien" o quien no llegó, nada.
--   · Una aprobación humana lo resuelve: cuenta solo el reporte posterior
--     al último presencial suyo aprobado (comparado con su `creado`).
--   · Sin tabla nueva, sin etiqueta pública, sin sanción: un reporte = revisión.
--     A quien organiza nunca se le dice quién reportó.
--   · Nada cambia para eventos ya publicados ni para lo virtual.
--
-- Solo reemplaza revisar_evento() (create or replace) con lo de
-- 20261101010000 más un bloque. No toca datos. Segura en vivo.
-- =====================================================================

-- ¿Hay un "Algo no estuvo bien" de alguien que llegó, después del último presencial aprobado de esta persona?
create or replace function public.tiene_reporte_sin_revisar(p_organizador uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.todo_bien t
    join public.eventos r on r.id = t.evento_id
    join public.llegadas l on l.evento_id = t.evento_id and l.perfil_id = t.perfil_id
    where r.organizador_id = p_organizador and r.modalidad = 'presencial'
      and not t.bien and t.perfil_id <> p_organizador
      and t.creado > coalesce((
        select max(a.creado) from public.eventos a
        where a.organizador_id = p_organizador and a.modalidad = 'presencial' and a.revision = 'aprobada'
      ), '-infinity'::timestamptz)
  )
$$;
comment on function public.tiene_reporte_sin_revisar(uuid) is 'Interna de revisar_evento: un "Algo no estuvo bien" de quien llegó a un presencial de esta persona, posterior a su último presencial aprobado.';

revoke execute on function public.tiene_reporte_sin_revisar(uuid) from public, anon, authenticated;

create or replace function public.revisar_evento() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  estado_lugar text;
begin
  if new.modalidad = 'presencial' then
    select estado into estado_lugar from public.lugares where id = new.lugar_id and activo;
    if estado_lugar is null or estado_lugar = 'rechazado' then
      raise exception 'Un evento presencial solo se hace en un lugar del catálogo de DORA.';
    end if;
  end if;

  if tg_op = 'INSERT' then
    new.revision := 'no_requiere';
    if new.modalidad = 'presencial' and not exists (
      select 1 from public.eventos
      where organizador_id = new.organizador_id and modalidad = 'presencial' and revision = 'aprobada'
    ) then
      if new.proposito is null or char_length(btrim(new.proposito)) < 20 then
        raise exception 'Tu primer presencial lo revisa una persona de DORA: contanos por qué y para quién es.';
      end if;
      new.revision := 'pendiente';
    end if;
    if new.modalidad = 'presencial' and estado_lugar = 'en_revision' then
      new.revision := 'pendiente';
    end if;
    if new.modalidad = 'presencial' and public.tiene_reporte_sin_revisar(new.organizador_id) then
      new.revision := 'pendiente';
    end if;
  elsif estado_lugar = 'en_revision' and new.lugar_id is distinct from old.lugar_id then
    raise exception 'Para usar un lugar nuevo, armá otras ganas: así lo revisamos antes.';
  end if;
  return new;
end $$;
