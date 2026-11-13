-- =====================================================================
-- Tu zona (13 nov 2026, ítem s5-10, parte 1 de 2).
--
-- Cada persona puede elegir su zona (opcional) de una lista cerrada:
-- zonas 1 a 18 de la ciudad, Mixco, Villa Nueva, San Miguel Petapa,
-- Santa Catarina Pinula y Antigua (web/src/dominio/zonas.ts). Nunca una
-- dirección ni coordenadas. "Cerca" pone primero las ganas de tu zona.
--
-- Va en su propia tabla y NO en perfiles: perfiles la leen otras personas,
-- la zona solo la ve y la cambia su dueña. Sin zona = sin fila.
--
-- Solo agrega una tabla. No toca datos. Segura en vivo.
-- =====================================================================

create table public.zonas_de_perfil (
  perfil_id uuid primary key references public.perfiles (id) on delete cascade,
  zona text not null,
  actualizado timestamptz not null default now(),
  constraint zonas_de_perfil_zona_valida check (zona in (
    'Zona 1','Zona 2','Zona 3','Zona 4','Zona 5','Zona 6','Zona 7','Zona 8','Zona 9',
    'Zona 10','Zona 11','Zona 12','Zona 13','Zona 14','Zona 15','Zona 16','Zona 17','Zona 18',
    'Mixco','Villa Nueva','San Miguel Petapa','Santa Catarina Pinula','Antigua'
  ))
);
comment on table public.zonas_de_perfil is 'La zona que cada persona eligió (opcional). Solo la ve y la cambia ella.';

alter table public.zonas_de_perfil enable row level security;

create policy zonas_de_perfil_solo_tuya on public.zonas_de_perfil
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

revoke all on public.zonas_de_perfil from anon, authenticated;
grant select, delete on public.zonas_de_perfil to authenticated;
grant insert (perfil_id, zona), update (zona, actualizado) on public.zonas_de_perfil to authenticated;
