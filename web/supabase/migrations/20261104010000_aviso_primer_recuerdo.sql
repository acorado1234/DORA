-- =====================================================================
-- Aviso "Ya hay fotos" (4 nov 2026, ítem s5-4 "Recuerdos 2/2").
--
-- Cuando llega la PRIMERA foto de unas ganas, a quienes se apuntaron (y a
-- quien organiza) les llega un aviso dentro de la app, uno solo por ganas.
-- Nunca a quien subió la foto. Las fotos siguientes no avisan otra vez.
--
-- Solo agrega un tipo de aviso, una función y un disparador. No toca datos.
-- Segura en vivo.
-- =====================================================================

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check
  check (tipo in ('faltan_2','se_armo','aprobada','rechazada','bienvenida','por_tu_invitacion','algo_no_bien','otra_vez','primer_recuerdo'));

create or replace function public.avisar_primer_recuerdo() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.recuerdos where evento_id = new.evento_id) = 1 then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select quien, 'primer_recuerdo', new.evento_id from (
        select i.perfil_id as quien from public.inscripciones i where i.evento_id = new.evento_id
        union
        select e.organizador_id from public.eventos e where e.id = new.evento_id
      ) personas
      where quien <> new.perfil_id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  end if;
  return new;
end $$;

revoke execute on function public.avisar_primer_recuerdo() from public, anon, authenticated;

create trigger recuerdos_avisar_primero
  after insert on public.recuerdos
  for each row execute function public.avisar_primer_recuerdo();
