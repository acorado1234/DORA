-- =====================================================================
-- Quien arma unas ganas queda apuntado cuando se aprueban (26 oct 2026).
--
-- El primer presencial de cada organizador nace "pendiente" y la base no
-- deja apuntarse a un evento sin publicar, así que quien lo armó quedaba
-- fuera: al aprobarlo contaba 4 de 5 aunque fueran 5.
--
-- Ahora, cuando un evento pasa de 'pendiente' a 'aprobada' (por
-- aprobar_evento o por quien revise en el panel), se apunta a quien
-- organiza con 1 cupo. Si ya estaba, no pasa nada. Si la inscripción ya
-- cerró o no hay cupo, la aprobación sigue igual: la persona se apunta
-- a mano como cualquiera.
--
-- Solo agrega una función y un trigger. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.apuntar_organizador_al_aprobar() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  begin
    insert into public.inscripciones (evento_id, perfil_id)
      values (new.id, new.organizador_id)
      on conflict (evento_id, perfil_id) do nothing;
  exception when raise_exception then
    null; -- validar_inscripcion dijo que no (cerró o sin cupo): la aprobación no se frena.
  end;
  return new;
end $$;

revoke execute on function public.apuntar_organizador_al_aprobar() from public, anon, authenticated;

create trigger eventos_apuntar_organizador_al_aprobar
  after update of revision on public.eventos
  for each row
  when (old.revision = 'pendiente' and new.revision = 'aprobada')
  execute function public.apuntar_organizador_al_aprobar();
