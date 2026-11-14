-- =====================================================================
-- Pasar la batuta, parte 1 de 2 (14 nov 2026, ítem s8-3).
--
-- Quien ya llegó (verificado) a 2 encuentros de una comunidad y nunca
-- organizó ahí recibe la invitación "¿Querés armar el próximo vos?"
-- (la regla vive en web/src/dominio/comunidades.ts). Si toca "Ahora no",
-- DORA no se lo vuelve a ofrecer en esa comunidad por 30 días.
--
-- Solo se guarda eso: quién dijo "Ahora no", en qué comunidad y hasta
-- cuándo. Cada persona ve solo las suyas; nadie más las lee. No se escribe
-- directo: solo con ocultar_invitacion_a_organizar(), que usa tu sesión
-- y siempre pone 30 días (dos veces = una sola fila).
--
-- Solo agrega una tabla y una función. No toca datos. Segura en vivo.
-- =====================================================================

create table public.invitaciones_a_organizar_ocultas (
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  comunidad_id uuid not null references public.comunidades (id) on delete cascade,
  hasta timestamptz not null,
  primary key (perfil_id, comunidad_id)
);
comment on table public.invitaciones_a_organizar_ocultas is '"Ahora no" a la invitación de armar el próximo encuentro de una comunidad. Solo la ve su dueña.';

alter table public.invitaciones_a_organizar_ocultas enable row level security;

create policy invitaciones_a_organizar_ocultas_solo_tuyas on public.invitaciones_a_organizar_ocultas
  for select to authenticated
  using (perfil_id = (select auth.uid()));

revoke all on public.invitaciones_a_organizar_ocultas from anon, authenticated;
grant select (perfil_id, comunidad_id, hasta) on public.invitaciones_a_organizar_ocultas to authenticated;

create function public.ocultar_invitacion_a_organizar(p_comunidad uuid)
returns timestamptz
language sql
security definer
set search_path = public
as $$
  insert into public.invitaciones_a_organizar_ocultas (perfil_id, comunidad_id, hasta)
  select auth.uid(), c.id, now() + interval '30 days'
  from public.comunidades c
  where c.id = p_comunidad and auth.uid() is not null
  on conflict (perfil_id, comunidad_id) do update set hasta = excluded.hasta
  returning hasta;
$$;
comment on function public.ocultar_invitacion_a_organizar(uuid) is '"Ahora no": oculta la invitación a organizar en esa comunidad por 30 días, solo para quien la llama.';

revoke all on function public.ocultar_invitacion_a_organizar(uuid) from public, anon;
grant execute on function public.ocultar_invitacion_a_organizar(uuid) to authenticated;
