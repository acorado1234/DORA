-- =====================================================================
-- ¿Repetimos? (1 nov 2026, ítem s3-1 de la ruta a la beta).
--
-- Cuando unas ganas en persona ya terminaron, quienes marcaron "Ya llegué"
-- dicen "Repetimos" o "Esta vez no". Cada quien ve y cambia solo su voto.
-- Quien organiza (y un admin) solo ve el CONTEO, nunca quién dijo qué
-- (contar_repetimos). Sin mensajes privados.
--
-- Solo agrega una tabla y tres funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.repeticiones (
  evento_id uuid not null references public.eventos (id) on delete cascade,
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  quiere    boolean not null,
  creada    timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
comment on table public.repeticiones is '¿Repetimos? después de unas ganas. Cada quien ve solo su voto; quien organiza solo el conteo (contar_repetimos).';

alter table public.repeticiones enable row level security;
revoke all on public.repeticiones from anon, authenticated;
grant select (evento_id, perfil_id, quiere, creada) on public.repeticiones to authenticated;
grant insert (evento_id, quiere), update (quiere) on public.repeticiones to authenticated;

-- ¿Llegué a estas ganas y ya terminaron (sin cancelarse)? Solo entonces se vota.
create or replace function public.puede_votar_repetir(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eventos e
    join public.llegadas l on l.evento_id = e.id and l.perfil_id = auth.uid()
    where e.id = p_evento and not e.cancelado
      and now() >= e.inicia_en + make_interval(mins => e.duracion_min)
  )
$$;

revoke execute on function public.puede_votar_repetir(uuid) from public, anon;
grant execute on function public.puede_votar_repetir(uuid) to authenticated;

create policy repeticiones_ver on public.repeticiones for select to authenticated using (perfil_id = (select auth.uid()));
create policy repeticiones_votar on public.repeticiones for insert to authenticated
  with check (perfil_id = (select auth.uid()) and public.puede_votar_repetir(evento_id));
create policy repeticiones_cambiar on public.repeticiones for update to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()) and public.puede_votar_repetir(evento_id));

-- Cuántas personas quieren repetir. Solo para quien organiza y admins; nunca quién.
create or replace function public.contar_repetimos(p_evento uuid) returns integer
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not (public.es_admin() or public.es_organizador(p_evento)) then
    raise exception 'Solo quien organiza ve cuántos quieren repetir.';
  end if;
  return (select count(*)::integer from public.repeticiones where evento_id = p_evento and quiere);
end $$;

revoke execute on function public.contar_repetimos(uuid) from public, anon;
grant execute on function public.contar_repetimos(uuid) to authenticated;
