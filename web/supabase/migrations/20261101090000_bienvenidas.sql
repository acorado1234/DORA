-- =====================================================================
-- "Dar la bienvenida" (1 nov 2026, ítems s3-6 y parte de m02).
--
-- En unas ganas en persona, quien organiza le da la bienvenida a alguien
-- que marcó "Ya llegué" (lo revisa la base). Al darla:
--   · si la persona todavía no es miembro de la comunidad, queda como
--     miembro, también en comunidades "Al primer encuentro" (es su puerta);
--   · le llega un aviso dentro de la app.
-- La ven la persona, quien la dio, quien organiza y admins. Sin chat.
--
-- Solo agrega una tabla, un disparador y un tipo de aviso. No toca datos.
-- Segura en vivo.
-- =====================================================================

create table public.bienvenidas (
  evento_id uuid not null references public.eventos (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  dada_por  uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  creada    timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
comment on table public.bienvenidas is 'Bienvenida de quien organiza a alguien que llegó a unas ganas. Hace miembro a la persona (también en comunidades Al primer encuentro).';

alter table public.bienvenidas enable row level security;
revoke all on public.bienvenidas from anon, authenticated;
grant select (evento_id, perfil_id, dada_por, creada) on public.bienvenidas to authenticated;
grant insert (evento_id, perfil_id) on public.bienvenidas to authenticated;

create policy bienvenidas_ver on public.bienvenidas for select to authenticated using (
  perfil_id = (select auth.uid()) or dada_por = (select auth.uid()) or public.es_organizador(evento_id) or public.es_admin()
);
create policy bienvenidas_dar on public.bienvenidas for insert to authenticated with check (
  dada_por = (select auth.uid())
  and perfil_id <> (select auth.uid())
  and public.es_organizador(evento_id)
  and exists (select 1 from public.llegadas l where l.evento_id = bienvenidas.evento_id and l.perfil_id = bienvenidas.perfil_id)
);

-- Un tipo de aviso más.
alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida'));

create or replace function public.al_dar_bienvenida() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  comunidad uuid;
begin
  select comunidad_id into comunidad from public.eventos where id = new.evento_id;
  if comunidad is not null then
    insert into public.miembros (comunidad_id, perfil_id) values (comunidad, new.perfil_id)
      on conflict do nothing;
  end if;
  insert into public.avisos (perfil_id, tipo, evento_id) values (new.perfil_id, 'bienvenida', new.evento_id)
    on conflict (perfil_id, evento_id, tipo) do nothing;
  return new;
end $$;

revoke execute on function public.al_dar_bienvenida() from public, anon, authenticated;

create trigger bienvenidas_al_dar
  after insert on public.bienvenidas
  for each row execute function public.al_dar_bienvenida();
