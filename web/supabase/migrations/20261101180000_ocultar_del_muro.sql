-- =====================================================================
-- Quien creó la comunidad oculta publicaciones de su muro (1 nov 2026, ítem w06).
--
--   · ocultar_publicacion(p): quien creó la comunidad (o un gestor
--     verificado de una institución) oculta una publicación ajena de su
--     muro. Un admin también puede.
--   · Solo ocultar: volver a mostrarla lo decide el equipo de DORA en
--     /admin/reportes, para que nadie se salte una revisión.
--   · Quien la escribió la sigue viendo, con el aviso de que se ocultó.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.ocultar_publicacion(p_publicacion uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  pub public.publicaciones%rowtype;
begin
  select * into pub from public.publicaciones where id = p_publicacion;
  if not found or pub.comunidad_id is null then raise exception 'Esa publicación no está en el muro de una comunidad.'; end if;
  if pub.autor_id = auth.uid() then raise exception 'Lo tuyo lo podés borrar o editar.'; end if;
  if not (
    public.es_admin()
    or exists (select 1 from public.comunidades c where c.id = pub.comunidad_id and c.creada_por = auth.uid())
    or public.es_gestor_verificado(pub.comunidad_id)
  ) then
    raise exception 'Solo quien creó la comunidad oculta publicaciones de su muro.';
  end if;
  update public.publicaciones set oculta = true where id = p_publicacion;
end $$;

revoke execute on function public.ocultar_publicacion(uuid) from public, anon;
grant execute on function public.ocultar_publicacion(uuid) to authenticated;
