-- =====================================================================
-- Seña para encontrarse (1 nov 2026, ítem s3-4).
--
-- Quien se sumó a unas ganas en persona puede dejar una seña corta
-- ("camisa roja, mochila verde") para que el grupo la encuentre. Las demás
-- personas apuntadas la ven SOLO cerca de la hora: desde 2 h antes de que
-- empiece hasta 1 h después de que termina (lo revisa la base). Fuera de
-- esa ventana, cada quien ve solo la suya. Sin fotos ni teléfonos.
--
-- Solo agrega una tabla y una función. No toca datos. Segura en vivo.
-- =====================================================================

create table public.senas (
  evento_id uuid not null references public.eventos (id) on delete cascade,
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  texto     text not null check (char_length(btrim(texto)) between 3 and 80),
  creada    timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
comment on table public.senas is 'Seña para encontrarse en unas ganas. Las demás personas apuntadas la ven solo cerca de la hora (en_ventana_sena).';

alter table public.senas enable row level security;
revoke all on public.senas from anon, authenticated;
grant select (evento_id, perfil_id, texto, creada) on public.senas to authenticated;
grant insert (evento_id, texto), update (texto), delete on public.senas to authenticated;

create or replace function public.en_ventana_sena(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eventos e
    where e.id = p_evento and not e.cancelado and e.modalidad = 'presencial'
      and now() between e.inicia_en - interval '2 hours' and e.inicia_en + make_interval(mins => e.duracion_min) + interval '1 hour'
  )
$$;

revoke execute on function public.en_ventana_sena(uuid) from public, anon;
grant execute on function public.en_ventana_sena(uuid) to authenticated;

create policy senas_ver on public.senas for select to authenticated using (
  perfil_id = (select auth.uid())
  or (public.esta_inscrito(evento_id) and public.en_ventana_sena(evento_id))
);
create policy senas_poner on public.senas for insert to authenticated
  with check (perfil_id = (select auth.uid()) and public.esta_inscrito(evento_id));
create policy senas_cambiar on public.senas for update to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));
create policy senas_quitar on public.senas for delete to authenticated using (perfil_id = (select auth.uid()));
