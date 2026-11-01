-- =====================================================================
-- Cómo se entra a una comunidad (1 nov 2026, ítem m01; respuesta de Adrián a ad03).
--
-- Quien crea la comunidad elige:
--   · abierta          → cualquiera toca "Unirme" (la de siempre).
--   · primer_encuentro → sos parte cuando vas a unas ganas y te reciben (s3-6).
--   · invitacion       → solo con el enlace de alguien que ya está (s4-1).
-- Mientras la comunidad no nace (menos de 5), cualquiera se une igual: son
-- sus fundadores. Quien la creó (o sus gestores) puede cambiar la forma.
--
-- Solo agrega una columna (las que existen quedan 'abierta'), una función y
-- reemplaza la política de unirse y la vista con una columna más al final.
-- Segura en vivo.
-- =====================================================================

alter table public.comunidades
  add column forma_de_entrar text not null default 'abierta'
    check (forma_de_entrar in ('abierta','primer_encuentro','invitacion'));
comment on column public.comunidades.forma_de_entrar is 'abierta: Unirme libre. primer_encuentro: por la bienvenida en unas ganas. invitacion: con el enlace de un miembro.';

grant insert (forma_de_entrar), update (forma_de_entrar) on public.comunidades to authenticated;

-- La misma vista de siempre, con forma_de_entrar al final.
create or replace view public.comunidades_resumen with (security_invoker = true) as
  select c.id, c.slug, c.nombre, c.tipo, c.subtipo, c.area, c.descripcion, c.color, c.departamento,
         c.verificada, c.creada_por, c.creada,
         (select count(*) from public.miembros m where m.comunidad_id = c.id)::integer as miembros,
         (c.tipo = 'institucion' or (select count(*) from public.miembros m where m.comunidad_id = c.id) >= public.nace()) as nacio,
         c.forma_de_entrar
  from public.comunidades c;

-- ¿Se puede entrar con "Unirme"? En abiertas, siempre; en las demás, solo mientras no nace.
create or replace function public.puede_unirse_directo(p_comunidad uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.comunidades c
    where c.id = p_comunidad and (
      c.forma_de_entrar = 'abierta'
      or (c.tipo = 'abierta' and (select count(*) from public.miembros m where m.comunidad_id = c.id) < public.nace())
    )
  )
$$;

revoke execute on function public.puede_unirse_directo(uuid) from public, anon;
grant execute on function public.puede_unirse_directo(uuid) to authenticated;

drop policy miembros_unir on public.miembros;
create policy miembros_unir on public.miembros for insert to authenticated
  with check (perfil_id = (select auth.uid()) and public.puede_unirse_directo(comunidad_id));
