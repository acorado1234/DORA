-- =====================================================================
-- El texto que sí se revisó, la base (20 dic 2026, ítem s58-1).
--
-- Quien organiza puede cambiar el título y la descripción de un presencial ya
-- aprobado. Desde ahora, mientras el texto no sea el que leyó una persona de
-- DORA, confianza_publica_ganas() deja de decir que se revisó. Nadie pierde su
-- lugar: el encuentro sigue abierto, con su fecha y su mínimo.
--
--   · Tabla textos_revisados: guarda el texto REVISADO. Que exista la fila
--     significa "el texto de hoy no es el revisado".
--   · Un disparador la llena al editar y la borra si el texto vuelve a ser el
--     mismo. Una segunda edición no pisa el original, solo mueve cambiado_en.
--   · Solo un admin la lee. Nadie escribe directo.
--   · Un admin decide: aceptar_texto() o volver_al_texto_revisado().
--     aceptar_texto pide el cambiado_en que vio en pantalla: si quien organiza
--     cambió el texto otra vez mientras tanto, no se acepta sin leerlo.
--
-- Lo editado antes de esta migración no se puede saber: no aplica hacia atrás.
-- Solo agrega una tabla, un disparador y funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.textos_revisados (
  evento_id    uuid primary key references public.eventos (id) on delete cascade,
  titulo       text not null,
  descripcion  text,
  cambiado_en  timestamptz not null default clock_timestamp()
);
comment on table public.textos_revisados is 'El texto que leyó una persona de DORA, de unas ganas presenciales que después cambiaron. Si hay fila, el texto de hoy no es el revisado.';

alter table public.textos_revisados enable row level security;
revoke all on public.textos_revisados from anon, authenticated;
grant select (evento_id, titulo, descripcion, cambiado_en) on public.textos_revisados to authenticated;

create policy textos_revisados_ver on public.textos_revisados for select to authenticated
  using (public.es_admin());

-- ===== al editar ======================================================
create or replace function public.guardar_texto_revisado() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.textos_revisados (evento_id, titulo, descripcion)
  values (old.id, old.titulo, old.descripcion)
  on conflict (evento_id) do update set cambiado_en = clock_timestamp();

  delete from public.textos_revisados t
  where t.evento_id = new.id and t.titulo = new.titulo and t.descripcion is not distinct from new.descripcion;
  return null;
end;
$$;
revoke execute on function public.guardar_texto_revisado() from public, anon, authenticated;

create trigger eventos_guardar_texto_revisado
  after update of titulo, descripcion on public.eventos
  for each row
  when (
    old.revision = 'aprobada' and old.modalidad = 'presencial'
    and (old.titulo is distinct from new.titulo or old.descripcion is distinct from new.descripcion)
  )
  execute function public.guardar_texto_revisado();

-- ===== lo que decide un admin =========================================
create or replace function public.aceptar_texto(p_evento uuid, p_cambiado_en timestamptz) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa eventos.'; end if;
  delete from public.textos_revisados where evento_id = p_evento and cambiado_en = p_cambiado_en;
  if not found then raise exception 'Ese texto ya no está esperando o cambió otra vez. Volvé a leerlo.'; end if;
end;
$$;
comment on function public.aceptar_texto(uuid, timestamptz) is 'Solo admin: el texto de hoy queda como revisado. Pide el cambiado_en que se leyó, para no aceptar un texto que cambió después.';

create or replace function public.volver_al_texto_revisado(p_evento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa eventos.'; end if;
  update public.eventos e set titulo = t.titulo, descripcion = t.descripcion
  from public.textos_revisados t
  where e.id = p_evento and t.evento_id = e.id;
  if not found then raise exception 'Ese texto ya no está esperando revisión.'; end if;
end;
$$;
comment on function public.volver_al_texto_revisado(uuid) is 'Solo admin: las ganas vuelven al texto que se revisó. El disparador borra la fila.';

revoke execute on function public.aceptar_texto(uuid, timestamptz), public.volver_al_texto_revisado(uuid) from public, anon;
grant execute on function public.aceptar_texto(uuid, timestamptz), public.volver_al_texto_revisado(uuid) to authenticated;

-- ===== lo que ve quien abre el enlace =================================
-- Misma función de s57-1 (20261219030000), con una condición más en revisado_este.
create or replace function public.confianza_publica_ganas(p_evento uuid)
returns table (revisado_este boolean, encuentros integer, llegaron integer)
  language sql stable security definer set search_path = '' as $$
  with estas as (
    select e.organizador_id,
           e.revision = 'aprobada' and e.modalidad = 'presencial'
             and not exists (select 1 from public.textos_revisados t where t.evento_id = e.id) as revisado_este
    from public.eventos e
    left join public.comunidades c on c.id = e.comunidad_id
    where e.id = p_evento
      and not e.cancelado
      and e.revision in ('no_requiere','aprobada')
      and e.publico <> 'estudiantes'
      and c.tipo is distinct from 'institucion'
      and e.inicia_en > now()
  ),
  llegadas_que_cuentan as (
    select l.evento_id, l.perfil_id
    from estas
    join public.eventos e on e.organizador_id = estas.organizador_id
    left join public.comunidades c on c.id = e.comunidad_id
    join public.llegadas l on l.evento_id = e.id
    join public.perfiles p on p.id = l.perfil_id
    where not e.cancelado
      and e.publico <> 'estudiantes'
      and c.tipo is distinct from 'institucion'
      and e.inicia_en + make_interval(mins => e.duracion_min) <= now()
      and l.verificada
      and l.perfil_id <> e.organizador_id
      and p.creado <= now() - interval '7 days'
  ),
  con_historia as (
    select q.evento_id from llegadas_que_cuentan q group by q.evento_id having count(*) >= 3
  ),
  historia as (
    select count(distinct q.evento_id)::integer as encuentros, count(distinct q.perfil_id)::integer as llegaron
    from llegadas_que_cuentan q
    where q.evento_id in (select h.evento_id from con_historia h)
  )
  select estas.revisado_este, nullif(historia.encuentros, 0), nullif(historia.llegaron, 0)
  from estas cross join historia
$$;
