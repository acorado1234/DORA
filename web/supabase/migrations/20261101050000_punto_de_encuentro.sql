-- =====================================================================
-- Punto de encuentro (1 nov 2026, ítem s3-3 de la ruta a la beta).
--
-- Una línea como "en la entrada, mesa con el tablero amarillo" que solo ven
-- quienes se sumaron a unas ganas (y quien organiza y admins). Vive en una
-- tabla aparte, igual que el enlace de los virtuales (eventos_enlaces): así
-- la base puede esconderla fila por fila, cosa que un permiso por columna no
-- puede hacer. Solo quien organiza la escribe.
--
-- Solo agrega una tabla. No toca datos. Segura en vivo.
-- =====================================================================

create table public.puntos_encuentro (
  evento_id   uuid primary key references public.eventos (id) on delete cascade,
  texto       text not null check (char_length(btrim(texto)) between 3 and 120),
  actualizado timestamptz not null default now()
);
comment on table public.puntos_encuentro is 'Dónde exactamente se encuentran (una línea). Solo la ven quienes se sumaron, quien organiza y admins; solo quien organiza la escribe.';

alter table public.puntos_encuentro enable row level security;
revoke all on public.puntos_encuentro from anon, authenticated;
grant select (evento_id, texto, actualizado) on public.puntos_encuentro to authenticated;
grant insert (evento_id, texto), update (texto, actualizado), delete on public.puntos_encuentro to authenticated;

create policy puntos_ver on public.puntos_encuentro for select to authenticated using (
  public.es_admin() or public.es_organizador(evento_id) or public.esta_inscrito(evento_id)
);
create policy puntos_crear on public.puntos_encuentro for insert to authenticated with check (public.es_organizador(evento_id));
create policy puntos_editar on public.puntos_encuentro for update to authenticated
  using (public.es_organizador(evento_id)) with check (public.es_organizador(evento_id));
create policy puntos_borrar on public.puntos_encuentro for delete to authenticated using (public.es_organizador(evento_id));
