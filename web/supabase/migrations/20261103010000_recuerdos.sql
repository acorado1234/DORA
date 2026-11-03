-- =====================================================================
-- Recuerdos del encuentro (3 nov 2026, ítem s5-3): la base de las fotos.
--
--   · Sube fotos solo quien marcó "Ya llegué", desde que las ganas terminan
--     hasta 7 días después, máximo 3 por persona y ganas (lo revisa la base).
--   · Las ven solo las personas apuntadas, quien organiza y los admins.
--   · Nunca en ganas de una comunidad de institución (sin rostros de menores).
--   · El archivo vive en el bucket PRIVADO "recuerdos" (1 MB máx., jpeg/webp),
--     en <evento>/<persona>/<nombre>; se baja solo con enlace firmado.
--   · Se reportan como las publicaciones: con 3 personas, se oculta.
--
-- Las mismas reglas viven en web/src/dominio/recuerdos.ts (con su prueba).
-- Solo agrega: una tabla, un bucket, políticas y funciones; amplía el
-- motivo de reportes. No toca datos. Segura en vivo.
-- =====================================================================

create table public.recuerdos (
  id        uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  ruta      text not null unique,
  creado    timestamptz not null default now(),
  oculta    boolean not null default false,
  constraint recuerdos_ruta_propia check (
    ruta ~ ('^' || evento_id::text || '/' || perfil_id::text || '/[A-Za-z0-9_-]{1,64}\.(jpg|webp)$')
  )
);
comment on table public.recuerdos is 'Fotos de unas ganas en persona que ya pasaron. Las suben quienes llegaron; las ven quienes se apuntaron.';
comment on column public.recuerdos.ruta is 'Archivo en el bucket privado recuerdos: <evento>/<persona>/<nombre>.jpg|webp.';
comment on column public.recuerdos.oculta is 'Oculta por reportes (3 personas) o por un admin. La ven solo quien la subió y los admins.';
create index recuerdos_evento_idx on public.recuerdos (evento_id, creado);

alter table public.recuerdos enable row level security;
revoke all on public.recuerdos from anon, authenticated;
grant select (id, evento_id, perfil_id, ruta, creado, oculta) on public.recuerdos to authenticated;
grant insert (evento_id, ruta) on public.recuerdos to authenticated;
grant delete on public.recuerdos to authenticated;

-- ¿Puedo subir una foto más a estas ganas? Llegué, ya terminaron (hace 7 días
-- o menos), no se cancelaron, no son de una institución y llevo menos de 3.
create or replace function public.puede_subir_recuerdo(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eventos e
    join public.llegadas l on l.evento_id = e.id and l.perfil_id = auth.uid()
    left join public.comunidades c on c.id = e.comunidad_id
    where e.id = p_evento and not e.cancelado
      and coalesce(c.tipo, '') <> 'institucion'
      and now() between e.inicia_en + make_interval(mins => e.duracion_min)
                    and e.inicia_en + make_interval(mins => e.duracion_min) + interval '7 days'
  ) and (
    select count(*) from public.recuerdos where evento_id = p_evento and perfil_id = auth.uid()
  ) < 3
$$;

revoke execute on function public.puede_subir_recuerdo(uuid) from public, anon;
grant execute on function public.puede_subir_recuerdo(uuid) to authenticated;

-- ¿Puedo ver los recuerdos de estas ganas? Me apunté, las organizo o soy admin.
create or replace function public.puede_ver_recuerdos(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.es_admin() or public.esta_inscrito(p_evento) or public.es_organizador(p_evento)
$$;

revoke execute on function public.puede_ver_recuerdos(uuid) from public, anon;
grant execute on function public.puede_ver_recuerdos(uuid) to authenticated;

create policy recuerdos_ver on public.recuerdos for select to authenticated using (
  perfil_id = (select auth.uid())
  or public.es_admin()
  or (not oculta and public.puede_ver_recuerdos(evento_id))
);
create policy recuerdos_subir on public.recuerdos for insert to authenticated
  with check (perfil_id = (select auth.uid()) and public.puede_subir_recuerdo(evento_id));
create policy recuerdos_quitar on public.recuerdos for delete to authenticated
  using (perfil_id = (select auth.uid()));

-- El bucket: privado, 1 MB, solo fotos comprimidas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('recuerdos', 'recuerdos', false, 1048576, array['image/jpeg', 'image/webp'])
  on conflict (id) do nothing;

-- Se sube solo a la carpeta propia de unas ganas donde se puede subir.
create policy recuerdos_archivo_subir on storage.objects for insert to authenticated with check (
  bucket_id = 'recuerdos'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and public.puede_subir_recuerdo(((storage.foldername(name))[1])::uuid)
);
-- Se baja solo si la fila del recuerdo se ve (las reglas de arriba deciden).
create policy recuerdos_archivo_ver on storage.objects for select to authenticated using (
  bucket_id = 'recuerdos'
  and exists (select 1 from public.recuerdos r where r.ruta = name)
);
create policy recuerdos_archivo_quitar on storage.objects for delete to authenticated using (
  bucket_id = 'recuerdos'
  and (storage.foldername(name))[2] = (select auth.uid())::text
);

-- Reportar un recuerdo: como una publicación (solo lo que se ve, nunca lo propio).
alter table public.reportes drop constraint reportes_objeto_tipo_check;
alter table public.reportes add constraint reportes_objeto_tipo_check
  check (objeto_tipo in ('publicacion', 'evento', 'comunidad', 'perfil', 'pedido', 'recuerdo'));

drop policy reportes_crear on public.reportes;
create policy reportes_crear on public.reportes for insert to authenticated with check (
  autor_id = (select auth.uid())
  and (objeto_tipo <> 'publicacion' or exists (select 1 from public.publicaciones p where p.id = objeto_id and p.autor_id <> (select auth.uid())))
  and (objeto_tipo <> 'recuerdo' or exists (select 1 from public.recuerdos r where r.id = objeto_id and r.perfil_id <> (select auth.uid())))
);

-- Con 3 personas distintas, la publicación o el recuerdo se oculta hasta que lo revisen.
create or replace function public.ocultar_por_reportes() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.objeto_tipo in ('publicacion', 'recuerdo') and (
    select count(distinct autor_id) from public.reportes
    where objeto_tipo = new.objeto_tipo and objeto_id = new.objeto_id and not resuelto
  ) >= 3 then
    if new.objeto_tipo = 'publicacion' then
      update public.publicaciones set oculta = true where id = new.objeto_id;
    else
      update public.recuerdos set oculta = true where id = new.objeto_id;
    end if;
  end if;
  return new;
end $$;
