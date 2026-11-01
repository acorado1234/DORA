-- =====================================================================
-- "Ya llegué" (31 oct 2026, ítem c01 de la ruta a la beta).
--
-- En unas ganas en persona, quien dijo "Yo también" marca que ya llegó,
-- solo cerca de la hora: desde 30 min antes hasta 1 h después de que empieza
-- (lo revisa la base, no la página). Lo ven las personas inscritas en esas
-- ganas y los admins. Sin coordenadas: si algún día se verifica con el GPS,
-- el cálculo se hace en el teléfono y aquí solo sube sí/no (docs/SEGURIDAD.md).
--
-- Solo agrega una tabla y dos funciones de ayuda. No toca datos. Segura en vivo.
-- =====================================================================

create table public.llegadas (
  evento_id  uuid not null references public.eventos (id) on delete cascade,
  perfil_id  uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  verificada boolean not null default false,
  creada     timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
comment on table public.llegadas is '"Ya llegué": quién llegó a unas ganas en persona. Sin coordenadas. verificada la pone el teléfono (c02).';

alter table public.llegadas enable row level security;
revoke all on public.llegadas from anon, authenticated;
grant select (evento_id, perfil_id, verificada, creada) on public.llegadas to authenticated;
grant insert (evento_id) on public.llegadas to authenticated;

create or replace function public.esta_inscrito(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.inscripciones where evento_id = p_evento and perfil_id = auth.uid())
$$;

-- La ventana de llegada: 30 min antes a 1 h después de la hora, solo en ganas en persona publicadas.
create or replace function public.en_ventana_de_llegada(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eventos e
    where e.id = p_evento and e.modalidad = 'presencial' and not e.cancelado
      and e.revision in ('no_requiere','aprobada')
      and now() between e.inicia_en - interval '30 minutes' and e.inicia_en + interval '1 hour'
  )
$$;

revoke execute on function public.esta_inscrito(uuid), public.en_ventana_de_llegada(uuid) from public, anon;
grant execute on function public.esta_inscrito(uuid), public.en_ventana_de_llegada(uuid) to authenticated;

create policy llegadas_ver on public.llegadas for select to authenticated using (
  public.es_admin() or public.esta_inscrito(evento_id)
);
create policy llegadas_marcar on public.llegadas for insert to authenticated with check (
  perfil_id = (select auth.uid()) and public.esta_inscrito(evento_id) and public.en_ventana_de_llegada(evento_id)
);
