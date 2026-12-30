-- =====================================================================
-- Tu cielo, base (30 dic 2026, ítem s18-1 parte 1).
--
-- Dos funciones de solo lectura para dibujar "Tu cielo" en el perfil:
--
-- brillo_de_mis_comunidades(): por cada comunidad donde está quien pregunta,
--   cuántas personas distintas llegaron (llegada verificada) a encuentros no
--   cancelados de esa comunidad en los últimos 7 días, sin quien organiza
--   (igual que hito_de_comunidad). 0 = estrella tenue.
--
-- lazos_de_mis_comunidades(): pares de esas comunidades (a < b) con 2 o más
--   personas en común, sin contar a quien pregunta. Solo el conteo: nunca
--   quiénes. Los pares con 0 o 1 en común no salen.
--
-- Nunca ids de personas, nombres ni fotos. Anon no puede llamarlas.
-- Solo agrega funciones. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.brillo_de_mis_comunidades()
  returns table (comunidad_id uuid, llegaron integer)
  language sql stable security definer set search_path = '' as $$
  select m.comunidad_id,
    (select count(distinct l.perfil_id)::integer
       from public.llegadas l
       join public.eventos e on e.id = l.evento_id
      where e.comunidad_id = m.comunidad_id and not e.cancelado
        and e.inicia_en > now() - interval '7 days' and e.inicia_en <= now()
        and l.verificada and l.perfil_id <> e.organizador_id)
  from public.miembros m
  where m.perfil_id = (select auth.uid());
$$;

create or replace function public.lazos_de_mis_comunidades()
  returns table (comunidad_a uuid, comunidad_b uuid, en_comun integer)
  language sql stable security definer set search_path = '' as $$
  select a.comunidad_id, b.comunidad_id, count(*)::integer
  from public.miembros mia
  join public.miembros mib on mib.perfil_id = mia.perfil_id and mia.comunidad_id < mib.comunidad_id
  join public.miembros a on a.comunidad_id = mia.comunidad_id
  join public.miembros b on b.comunidad_id = mib.comunidad_id and b.perfil_id = a.perfil_id
  where mia.perfil_id = (select auth.uid())
    and a.perfil_id <> (select auth.uid())
  group by a.comunidad_id, b.comunidad_id
  having count(*) >= 2;
$$;

comment on function public.brillo_de_mis_comunidades() is 'Tu cielo (s18-1): personas distintas con llegada verificada en los últimos 7 días, por cada comunidad de quien pregunta. Nunca quiénes.';
comment on function public.lazos_de_mis_comunidades() is 'Tu cielo (s18-1): pares de comunidades de quien pregunta con 2 o más personas en común (sin contarla). Solo el conteo.';

revoke execute on function public.brillo_de_mis_comunidades(), public.lazos_de_mis_comunidades() from public, anon;
grant execute on function public.brillo_de_mis_comunidades(), public.lazos_de_mis_comunidades() to authenticated;
