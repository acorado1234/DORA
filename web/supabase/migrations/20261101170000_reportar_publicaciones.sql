-- =====================================================================
-- Reportar una publicación (1 nov 2026, ítem w07; "libertad con dirección").
--
--   · Cualquiera que VE una publicación la puede reportar (venta, spam,
--     ofensiva, pone en riesgo a alguien u otro motivo).
--   · Con 3 personas distintas que la reportan, se oculta sola hasta que
--     una persona de DORA la revisa. Quien la escribió la sigue viendo.
--   · El admin la revisa en /admin/reportes: la deja o la oculta
--     (resolver_reporte). Para eso, el admin puede leer publicaciones.
--   · Nadie ve quién reportó, salvo el admin.
--
-- Solo agrega una columna (todas quedan visibles), una función y un
-- disparador, y amplía dos políticas. No toca datos. Segura en vivo.
-- =====================================================================

alter table public.publicaciones add column oculta boolean not null default false;
comment on column public.publicaciones.oculta is 'Oculta por reportes (3 personas) o por un admin. La ven solo quien la escribió y los admins.';

drop policy publicaciones_ver on public.publicaciones;
create policy publicaciones_ver on public.publicaciones for select to authenticated using (
  autor_id = (select auth.uid())
  or public.es_admin()
  or (not oculta and (alcance = 'publico' or public.es_miembro(comunidad_id)))
);

-- Solo se reporta una publicación que se puede ver (la subconsulta respeta RLS).
drop policy reportes_crear on public.reportes;
create policy reportes_crear on public.reportes for insert to authenticated with check (
  autor_id = (select auth.uid())
  and (objeto_tipo <> 'publicacion' or exists (select 1 from public.publicaciones p where p.id = objeto_id and p.autor_id <> (select auth.uid())))
);

create index reportes_abiertos_idx on public.reportes (objeto_tipo, objeto_id) where not resuelto;

-- Con 3 personas distintas, la publicación se oculta hasta que la revisen.
create or replace function public.ocultar_por_reportes() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.objeto_tipo = 'publicacion' and (
    select count(distinct autor_id) from public.reportes
    where objeto_tipo = 'publicacion' and objeto_id = new.objeto_id and not resuelto
  ) >= 3 then
    update public.publicaciones set oculta = true where id = new.objeto_id;
  end if;
  return new;
end $$;

revoke execute on function public.ocultar_por_reportes() from public, anon, authenticated;

create trigger reportes_ocultar
  after insert on public.reportes
  for each row execute function public.ocultar_por_reportes();

-- El admin decide: la deja (visible) o la oculta. Cierra todos sus reportes abiertos.
create or replace function public.resolver_reporte(p_publicacion uuid, p_ocultar boolean) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo un admin revisa reportes.'; end if;
  update public.publicaciones set oculta = p_ocultar where id = p_publicacion;
  if not found then raise exception 'Esa publicación ya no existe.'; end if;
  update public.reportes set resuelto = true
    where objeto_tipo = 'publicacion' and objeto_id = p_publicacion and not resuelto;
end $$;

revoke execute on function public.resolver_reporte(uuid, boolean) from public, anon;
grant execute on function public.resolver_reporte(uuid, boolean) to authenticated;
