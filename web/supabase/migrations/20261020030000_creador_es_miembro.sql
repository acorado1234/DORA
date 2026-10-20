-- =====================================================================
-- Comunidades: quien crea una comunidad entra solo como su primer miembro.
-- Lo hace la base (no la app) para que sea atómico: nunca queda una
-- comunidad creada sin su creador adentro, aunque algo falle a la mitad.
-- Solo AGREGA (no borra ni cambia nada), así que es segura de correr en vivo.
-- =====================================================================

create or replace function public.unir_creador() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.creada_por is not null then
    insert into public.miembros (comunidad_id, perfil_id)
    values (new.id, new.creada_por)
    on conflict do nothing;
  end if;
  return new;
end $$;

revoke execute on function public.unir_creador() from public, anon, authenticated;

create trigger comunidades_unir_creador
  after insert on public.comunidades
  for each row execute function public.unir_creador();

-- Para listar "lo más nuevo primero" sin recorrer toda la tabla.
create index if not exists comunidades_creada_idx on public.comunidades (creada desc);
