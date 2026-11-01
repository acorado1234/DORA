-- =====================================================================
-- ¿Todo bien? (1 nov 2026, semana 3 de la ruta a la beta).
--
-- Desde que empiezan unas ganas en persona y hasta 7 días después de que
-- terminan, quien iba (o quien organiza) contesta en privado "Todo bien" o
-- "Algo no estuvo bien", con un detalle opcional.
--   · Solo lo ven la persona y el equipo de DORA (admins). Nunca quien
--     organiza ni el grupo.
--   · "Algo no estuvo bien" le llega como aviso a cada admin, sin el
--     detalle: el detalle se lee en /admin/cuidado.
--
-- Solo agrega una tabla, una función, un disparador y un tipo de aviso.
-- No toca datos. Segura en vivo.
-- =====================================================================

create table public.todo_bien (
  evento_id uuid not null references public.eventos (id) on delete cascade,
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  bien      boolean not null,
  detalle   text check (detalle is null or char_length(detalle) <= 600),
  creado    timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
comment on table public.todo_bien is '¿Todo bien? después de unas ganas en persona. Lo ven solo la persona y los admins; nunca quien organiza.';

alter table public.todo_bien enable row level security;
revoke all on public.todo_bien from anon, authenticated;
grant select (evento_id, perfil_id, bien, detalle, creado) on public.todo_bien to authenticated;
grant insert (evento_id, bien, detalle), update (bien, detalle) on public.todo_bien to authenticated;

-- ¿Puedo contestar? Iba (o organizo) unas ganas en persona publicadas que ya empezaron, hasta 7 días después.
create or replace function public.puede_decir_todo_bien(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eventos e
    where e.id = p_evento and e.modalidad = 'presencial' and not e.cancelado
      and e.revision in ('no_requiere','aprobada')
      and now() >= e.inicia_en
      and now() <= e.inicia_en + make_interval(mins => e.duracion_min) + interval '7 days'
      and (e.organizador_id = auth.uid()
           or exists (select 1 from public.inscripciones i where i.evento_id = e.id and i.perfil_id = auth.uid()))
  )
$$;

revoke execute on function public.puede_decir_todo_bien(uuid) from public, anon;
grant execute on function public.puede_decir_todo_bien(uuid) to authenticated;

create policy todo_bien_ver on public.todo_bien for select to authenticated
  using (perfil_id = (select auth.uid()) or public.es_admin());
create policy todo_bien_decir on public.todo_bien for insert to authenticated
  with check (perfil_id = (select auth.uid()) and public.puede_decir_todo_bien(evento_id));
create policy todo_bien_cambiar on public.todo_bien for update to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()) and public.puede_decir_todo_bien(evento_id));

-- ===== Aviso al equipo de DORA cuando algo no estuvo bien ==============
alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien'));

create or replace function public.avisar_algo_no_bien() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if not new.bien then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select a.perfil_id, 'algo_no_bien', new.evento_id from public.admins a
      on conflict (perfil_id, evento_id, tipo) do update set leido_en = null, creado = now();
  end if;
  return new;
end $$;

revoke execute on function public.avisar_algo_no_bien() from public, anon, authenticated;

create trigger todo_bien_avisar
  after insert or update of bien on public.todo_bien
  for each row execute function public.avisar_algo_no_bien();
