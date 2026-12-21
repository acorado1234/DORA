-- =====================================================================
-- CANCELAR UNAS GANAS, la base (20 dic 2026, ítem s60-1).
--
-- Antes: nada en la app podía cancelar unas ganas y borrar_mi_cuenta() las
-- cancelaba sin avisarle a nadie: la gente llegaba a un encuentro sin nadie.
--
--   · cancelar_ganas(evento, motivo): la llama quien organiza o un admin,
--     mientras no empiecen. El motivo sale de una lista cerrada, nunca es
--     texto libre. Llamarla otra vez no cambia nada.
--   · Tabla cancelaciones: el motivo y cuándo. La leen quien organiza,
--     quienes iban y admins. Nadie escribe directo.
--   · Aviso 'cancelada' a cada persona apuntada y a quien organiza, menos a
--     quien canceló. Sale de un disparador al cancelarse: así también avisa
--     borrar_mi_cuenta() (sin fila en cancelaciones: no hay motivo que contar).
--   · Se cierra la puerta directa: con sesión ya nadie cambia eventos.cancelado
--     a mano (así nadie cancela sin motivo ni "descancela").
--   · Te avisamos: 'cancelada' también sale al teléfono. Al revés que los otros
--     tipos, sale justo cuando el encuentro está cancelado. No cuenta para el
--     máximo del día. De noche la app pide solo lo urgente (p_solo_urgentes):
--     cancelaciones de lo que empieza en 12 h o menos; lo demás espera sin tomarse.
--
-- Solo agrega una tabla, un tipo de aviso, un disparador y funciones, y quita
-- un permiso que la app no usa. No toca datos. Segura en vivo.
-- =====================================================================

create table public.cancelaciones (
  evento_id uuid primary key references public.eventos (id) on delete cascade,
  motivo    text not null check (motivo in ('no_puedo','lugar','clima','otro','revision')),
  por_admin boolean not null,
  creado    timestamptz not null default now(),
  check (por_admin = (motivo = 'revision'))
);
comment on table public.cancelaciones is 'Por qué y cuándo se cancelaron unas ganas. Solo la escribe cancelar_ganas(). Sin fila, unas ganas canceladas no tienen motivo que contar.';

alter table public.cancelaciones enable row level security;
revoke all on public.cancelaciones from anon, authenticated;
grant select (evento_id, motivo, por_admin, creado) on public.cancelaciones to authenticated;

create policy cancelaciones_ver on public.cancelaciones for select to authenticated
  using (
    public.es_admin()
    or exists (select 1 from public.eventos e where e.id = evento_id and e.organizador_id = (select auth.uid()))
    or exists (select 1 from public.inscripciones i where i.evento_id = cancelaciones.evento_id and i.perfil_id = (select auth.uid()))
  );

revoke update (cancelado) on public.eventos from authenticated;

-- ===== El aviso a quienes iban ========================================
alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien','otra_vez','primer_recuerdo','seguis_yendo','quedaron_pocos','no_encuentra_lugar','cancelada'));

create or replace function public.avisar_cancelacion() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avisos (perfil_id, tipo, evento_id)
    select quien.perfil_id, 'cancelada', new.id
    from (
      select i.perfil_id from public.inscripciones i where i.evento_id = new.id
      union
      select new.organizador_id
    ) quien
    where quien.perfil_id is distinct from auth.uid()
    on conflict (perfil_id, evento_id, tipo) do nothing;
  return null;
end $$;
revoke execute on function public.avisar_cancelacion() from public, anon, authenticated;

create trigger eventos_avisar_cancelacion
  after update of cancelado on public.eventos
  for each row
  when (new.cancelado and not old.cancelado and new.inicia_en > now())
  execute function public.avisar_cancelacion();

-- ===== Cancelar =======================================================
create or replace function public.cancelar_ganas(p_evento uuid, p_motivo text) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  ev public.eventos%rowtype;
  organizo boolean;
begin
  if yo is null then raise exception 'Entrá a DORA para cancelar.'; end if;
  select * into ev from public.eventos where id = p_evento for update;
  organizo := ev.organizador_id = yo;
  if not found or not (organizo or public.es_admin()) then
    raise exception 'Solo quien organiza puede cancelar estas ganas.';
  end if;
  if ev.cancelado then return; end if;
  if ev.inicia_en <= now() then raise exception 'Ya empezó: no se puede cancelar.'; end if;
  if p_motivo is null
     or (organizo and p_motivo not in ('no_puedo','lugar','clima','otro'))
     or (not organizo and p_motivo <> 'revision') then
    raise exception 'Elegí un motivo de la lista.';
  end if;

  insert into public.cancelaciones (evento_id, motivo, por_admin) values (p_evento, p_motivo, not organizo);
  update public.eventos set cancelado = true where id = p_evento;
end $$;
comment on function public.cancelar_ganas(uuid, text) is 'Cancela unas ganas que no empezaron y avisa a quienes iban. Quien organiza: no_puedo, lugar, clima u otro. Un admin sobre ganas ajenas: revision.';

revoke execute on function public.cancelar_ganas(uuid, text) from public, anon;
grant execute on function public.cancelar_ganas(uuid, text) to authenticated;

-- ===== Te avisamos: tomar los avisos que faltan por mandar ============
-- La de s24-3 (20261218030000) con 'cancelada' y p_solo_urgentes. Se quita la de
-- dos parámetros para que no queden dos; quien la llame sin el tercero sigue igual.
drop function public.tomar_avisos_para_telefono(text, integer);

create function public.tomar_avisos_para_telefono(p_secreto text, p_limite integer default 50, p_solo_urgentes boolean default false)
  returns table (
    aviso_id uuid, perfil_id uuid, tipo text, evento_id uuid, titulo text, inicia_en timestamptz,
    es_estudiante boolean, es_de_su_institucion boolean, enviados_hoy integer, suscripciones jsonb
  )
  language sql volatile security definer set search_path = '' as $$
  with por_mandar as (
    select a.id, a.perfil_id
    from public.avisos a
    join public.eventos e on e.id = a.evento_id
    where public.es_secreto_de_envio(p_secreto)
      and a.tipo in ('se_armo', 'seguis_yendo', 'faltan_2', 'cancelada')
      and e.cancelado = (a.tipo = 'cancelada')
      and (not coalesce(p_solo_urgentes, false)
        or (a.tipo = 'cancelada' and e.inicia_en <= now() + interval '12 hours'))
      and a.creado > now() - interval '12 hours'
      and a.leido_en is null
      and e.revision in ('no_requiere', 'aprobada')
      and e.inicia_en > now()
      and (e.organizador_id = a.perfil_id
        or exists (select 1 from public.inscripciones i where i.evento_id = e.id and i.perfil_id = a.perfil_id))
      and exists (select 1 from public.suscripciones_aviso s where s.perfil_id = a.perfil_id)
      and not exists (select 1 from public.envios_aviso v where v.aviso_id = a.id)
    order by a.creado, a.id
    limit least(greatest(coalesce(p_limite, 50), 0), 100)
  ), tomados as (
    insert into public.envios_aviso (aviso_id, perfil_id)
      select id, perfil_id from por_mandar
      on conflict (aviso_id) do nothing
      returning envios_aviso.aviso_id
  )
  select a.id, a.perfil_id, a.tipo, e.id, e.titulo, e.inicia_en,
    p.confirmo_mayoria_en is null,
    coalesce(c.tipo = 'institucion' and c.verificada and (
      p.institucion_id = c.id
      or exists (select 1 from public.miembros m where m.comunidad_id = c.id and m.perfil_id = p.id)), false),
    (select count(*)::integer from public.envios_aviso v
      join public.avisos ya on ya.id = v.aviso_id and ya.tipo <> 'cancelada'
      where v.perfil_id = p.id and v.estado = 'enviado'
        and (v.creado at time zone 'America/Guatemala')::date = (now() at time zone 'America/Guatemala')::date),
    (select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth) order by s.creado_en)
      from public.suscripciones_aviso s where s.perfil_id = p.id)
  from tomados t
  join public.avisos a on a.id = t.aviso_id
  join public.eventos e on e.id = a.evento_id
  join public.perfiles p on p.id = a.perfil_id
  left join public.comunidades c on c.id = e.comunidad_id
  order by a.creado, a.id
$$;
comment on function public.tomar_avisos_para_telefono(text, integer, boolean) is 'Te avisamos: los avisos que faltan por mandar al teléfono, cada uno una sola vez. Con p_solo_urgentes, solo cancelaciones de lo que empieza en 12 h o menos. Pide el secreto del servidor; sin él no devuelve nada. Nunca nombres.';
revoke execute on function public.tomar_avisos_para_telefono(text, integer, boolean) from public;
grant execute on function public.tomar_avisos_para_telefono(text, integer, boolean) to anon, authenticated;
