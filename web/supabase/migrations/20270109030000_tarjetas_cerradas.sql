-- =====================================================================
-- Tarjetas cerradas (31 dic 2026, ítem s77-1): cuando alguien toca la X de
-- una tarjeta que DORA le propone ("Hace un mes", y luego "Tu segunda vez"),
-- queda anotado para no volver a mostrársela.
--
--   · Una fila por persona, tipo de tarjeta y clave (el encuentro o la
--     llegada de la que habla la tarjeta).
--   · Cada quien ve, agrega y quita SOLO lo suyo. Nadie elige perfil_id ni
--     creado: los pone la base. Anon, nada.
--   · Los tipos son una lista cerrada; si se agrega uno, se amplía aquí y
--     en web/src/dominio/hace-un-mes.ts (TIPOS_DE_TARJETA).
--   · Si la cuenta se borra, se va con ella (cascada desde perfiles).
--
-- No arma nada ni cambia ninguna regla. Solo agrega una tabla. Segura en vivo.
-- =====================================================================

create table public.tarjetas_cerradas (
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  tipo      text not null check (tipo in ('hace_un_mes', 'segunda_vez')),
  clave     uuid not null,
  creado    timestamptz not null default now(),
  primary key (perfil_id, tipo, clave)
);
comment on table public.tarjetas_cerradas is 'Tarjetas que cada persona cerró con la X ("Hace un mes", "Tu segunda vez"). Cada quien solo lo suyo.';

alter table public.tarjetas_cerradas enable row level security;
revoke all on public.tarjetas_cerradas from anon, authenticated;
grant select, delete on public.tarjetas_cerradas to authenticated;
grant insert (tipo, clave) on public.tarjetas_cerradas to authenticated;

create policy tarjetas_cerradas_ver on public.tarjetas_cerradas for select to authenticated
  using (perfil_id = (select auth.uid()));
create policy tarjetas_cerradas_agregar on public.tarjetas_cerradas for insert to authenticated
  with check (perfil_id = (select auth.uid()));
create policy tarjetas_cerradas_quitar on public.tarjetas_cerradas for delete to authenticated
  using (perfil_id = (select auth.uid()));
