-- =====================================================================
-- Tope por hora contra el spam (1 nov 2026, resto del ítem w07).
--
--   · Publicaciones: hasta 10 por persona en una hora.
--   · Reportes: hasta 20 por persona en una hora (para que reportar no se
--     use para tumbar publicaciones en masa).
-- Lo revisa la base antes de guardar; la app muestra el mensaje.
--
-- Solo agrega dos funciones y dos disparadores. No toca datos. Segura en vivo.
-- =====================================================================

create index if not exists publicaciones_autor_creada_idx on public.publicaciones (autor_id, creada desc);
create index if not exists reportes_autor_creado_idx on public.reportes (autor_id, creado desc);

create or replace function public.tope_de_publicaciones() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.publicaciones
      where autor_id = new.autor_id and creada > now() - interval '1 hour') >= 10 then
    raise exception 'Llegaste a 10 publicaciones en una hora. Esperá un rato para publicar otra.';
  end if;
  return new;
end $$;

create or replace function public.tope_de_reportes() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reportes
      where autor_id = new.autor_id and creado > now() - interval '1 hour') >= 20 then
    raise exception 'Ya mandaste muchos reportes en una hora. Esperá un rato.';
  end if;
  return new;
end $$;

revoke execute on function public.tope_de_publicaciones(), public.tope_de_reportes() from public, anon, authenticated;

create trigger publicaciones_tope
  before insert on public.publicaciones
  for each row execute function public.tope_de_publicaciones();

create trigger reportes_tope
  before insert on public.reportes
  for each row execute function public.tope_de_reportes();
