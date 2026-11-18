-- =====================================================================
-- Redes de la comunidad y marca "Creador" (18 nov 2026, ítem s13-1, parte 1).
--
-- Los perfiles no tienen seguidores: el creador brilla en SU comunidad.
--   · instagram, tiktok, web: las pone quien creó la comunidad, por la
--     función guardar_redes_de_comunidad (nadie más, ni los gestores).
--   · de_creador: la marca "Creador" la pone solo DORA (un admin), con
--     marcar_creador. Nadie la cambia con un update directo.
-- Solo comunidades abiertas: una institución nunca lleva redes ni la marca.
-- Nunca WhatsApp, Telegram ni Discord (aquí nadie ve tu número).
--
-- Solo agrega 4 columnas (vacías / false), 2 funciones y la vista de
-- siempre con 4 columnas más al final. Segura en vivo.
-- =====================================================================

alter table public.comunidades
  add column instagram  text check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  add column tiktok     text check (tiktok is null or tiktok ~ '^[A-Za-z0-9._]{2,24}$'),
  add column web        text check (web is null or (
    web ~ '^https://[^[:space:]]+\.[^[:space:]]+$' and char_length(web) <= 200
    and web !~* '(wa\.me|whatsapp|t\.me|telegram|discord)'
  )),
  add column de_creador boolean not null default false,
  add constraint comunidades_redes_solo_abiertas check (
    tipo = 'abierta' or (instagram is null and tiktok is null and web is null and not de_creador)
  );
comment on column public.comunidades.de_creador is 'Marca "Creador": la pone solo un admin (marcar_creador).';

-- Las redes las cambia solo quien creó la comunidad. Sin grant de update: todo pasa por aquí.
create or replace function public.guardar_redes_de_comunidad(
  p_comunidad uuid, p_instagram text, p_tiktok text, p_web text
) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  update public.comunidades
     set instagram = nullif(p_instagram, ''), tiktok = nullif(p_tiktok, ''), web = nullif(p_web, '')
   where id = p_comunidad and creada_por = (select auth.uid()) and tipo = 'abierta';
  if not found then raise exception 'Solo quien creó la comunidad pone sus redes.'; end if;
end $$;
revoke all on function public.guardar_redes_de_comunidad(uuid, text, text, text) from public, anon;
grant execute on function public.guardar_redes_de_comunidad(uuid, text, text, text) to authenticated;

-- La marca "Creador" la pone DORA.
create or replace function public.marcar_creador(p_comunidad uuid, p_valor boolean) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo DORA marca a un creador.'; end if;
  update public.comunidades set de_creador = p_valor where id = p_comunidad and tipo = 'abierta';
  if not found then raise exception 'Esa comunidad no lleva la marca Creador.'; end if;
end $$;
revoke all on function public.marcar_creador(uuid, boolean) from public, anon;
grant execute on function public.marcar_creador(uuid, boolean) to authenticated;

-- La misma vista de siempre, con las redes y la marca al final.
create or replace view public.comunidades_resumen with (security_invoker = true) as
  select c.id, c.slug, c.nombre, c.tipo, c.subtipo, c.area, c.descripcion, c.color, c.departamento,
         c.verificada, c.creada_por, c.creada,
         (select count(*) from public.miembros m where m.comunidad_id = c.id)::integer as miembros,
         (c.tipo = 'institucion' or (select count(*) from public.miembros m where m.comunidad_id = c.id) >= public.nace_comunidad()) as nacio,
         c.forma_de_entrar,
         c.instagram, c.tiktok, c.web, c.de_creador
  from public.comunidades c;
