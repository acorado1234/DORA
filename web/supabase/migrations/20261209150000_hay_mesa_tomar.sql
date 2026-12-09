-- =====================================================================
-- Hay mesa (2/2) · base (9 dic 2026, ítem s36-2): un hueco se vuelve ganas
-- con un toque y queda tomado, para que no se armen dos ganas iguales.
--
--   · Columna huecos_lugar.evento_id: las ganas que tomaron el hueco.
--     Única (un hueco, unas ganas). Quien tiene sesión la ve, para que la
--     idea diga "Ya hay unas ganas así" y lleve a sumarse. Nadie la escribe
--     directo: solo la función tomar_hueco.
--   · Función tomar_hueco(hueco, evento): quien organizó esas ganas las ata
--     al hueco. Solo si son suyas, presenciales, no canceladas, en el mismo
--     lugar del catálogo y a la misma hora (regla de fuego 2: el lugar ya
--     viene del catálogo). Las ganas se crean por el flujo de siempre, con
--     sus mínimos y la revisión del primer presencial (reglas 1 y 3).
--     Devuelve false si alguien lo tomó primero; si esas ganas se
--     cancelaron, el hueco vuelve a estar libre.
--
-- Solo agrega una columna (vacía) y una función. No toca datos. Segura en vivo.
-- =====================================================================

alter table public.huecos_lugar
  add column evento_id uuid unique references public.eventos (id) on delete set null;
comment on column public.huecos_lugar.evento_id is 'Las ganas que tomaron este hueco ("Lo armo"). Solo la escribe tomar_hueco().';

grant select (evento_id) on public.huecos_lugar to authenticated;

create or replace function public.tomar_hueco(p_hueco uuid, p_evento uuid) returns boolean
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  h  public.huecos_lugar%rowtype;
begin
  if yo is null then
    raise exception 'Entrá a DORA para armarlo.';
  end if;

  select * into h from public.huecos_lugar where id = p_hueco;
  if not found or not h.activo or h.inicia_en <= now() then
    raise exception 'Esa mesa ya no está. Mirá las otras ideas de la semana.';
  end if;

  if not exists (
    select 1 from public.eventos e
    where e.id = p_evento and e.organizador_id = yo and not e.cancelado
      and e.modalidad = 'presencial' and e.lugar_id = h.lugar_id and e.inicia_en = h.inicia_en
  ) then
    raise exception 'Esas ganas no son de esta mesa.';
  end if;

  update public.huecos_lugar set evento_id = p_evento
  where id = p_hueco
    and (evento_id is null
         or evento_id = p_evento
         or exists (select 1 from public.eventos e where e.id = huecos_lugar.evento_id and e.cancelado));
  return found;
end;
$$;
comment on function public.tomar_hueco(uuid, uuid) is 'Hay mesa: ata unas ganas recién armadas a su hueco. false = alguien lo tomó primero.';

revoke execute on function public.tomar_hueco(uuid, uuid) from public, anon;
grant execute on function public.tomar_hueco(uuid, uuid) to authenticated;
