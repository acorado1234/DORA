-- ME QUIERO IR (s30-1): la salida temprana de un encuentro presencial.
--
-- "Me voy, todo bien" deja una fila: quién se fue y cuándo. Nada más (sin
-- motivo, sin texto). Es privada: la ve solo la persona que se fue y el
-- equipo (admin). Nunca quien organiza ni el resto del grupo.
-- Solo se escribe con salir_temprano(): apuntada, presencial vigente y dentro
-- de la ventana (30 min antes de la hora hasta que termina, igual que
-- dominio/me-quiero-ir.ts). Las otras dos opciones (contacto de confianza y
-- 110) no guardan nada.
-- Solo agrega una tabla y una función. No toca datos.

create table public.salidas_tempranas (
  evento_id uuid not null references public.eventos (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  creada    timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
comment on table public.salidas_tempranas is '"Me quiero ir" (Me voy, todo bien): una fila por persona y encuentro. La ven solo la persona y el equipo; solo se escribe con salir_temprano().';

alter table public.salidas_tempranas enable row level security;
revoke all on public.salidas_tempranas from anon, authenticated;
grant select (evento_id, perfil_id, creada) on public.salidas_tempranas to authenticated;
create policy salidas_tempranas_la_propia_o_el_equipo on public.salidas_tempranas for select to authenticated
  using (perfil_id = (select auth.uid()) or public.es_admin());

create or replace function public.salir_temprano(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  ev record;
begin
  if yo is null then raise exception 'Iniciá sesión para avisar que te vas.'; end if;
  select e.modalidad, e.inicia_en, e.duracion_min, e.cancelado into ev
    from public.eventos e where e.id = p_evento;
  if not found or ev.modalidad <> 'presencial' or ev.cancelado then
    raise exception 'Este encuentro no tiene salida temprana.';
  end if;
  if not exists (
    select 1 from public.inscripciones i where i.evento_id = p_evento and i.perfil_id = yo
  ) then
    raise exception 'Solo quien está apuntada puede avisar que se va.';
  end if;
  if now() < ev.inicia_en - interval '30 minutes'
     or now() > ev.inicia_en + make_interval(mins => ev.duracion_min) then
    raise exception 'Esto se abre 30 min antes y se cierra cuando el encuentro termina.';
  end if;

  insert into public.salidas_tempranas (evento_id, perfil_id)
    values (p_evento, yo)
    on conflict (evento_id, perfil_id) do nothing;
end $$;

revoke execute on function public.salir_temprano(uuid) from public, anon;
grant execute on function public.salir_temprano(uuid) to authenticated;
