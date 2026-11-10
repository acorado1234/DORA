-- "Se armó" aunque dos personas entren a la vez (10 nov 2026, ítem s5-12).
-- Antes, el aviso solo salía si "antes de mí iban menos del mínimo". Cuando dos
-- inscripciones caen en la misma instrucción, el disparador de cada una ya ve a la
-- otra (van 6, "antes" 5) y nadie recibía "se armó". Ahora también sale si el
-- encuentro ya llegó al mínimo y todavía no hay ningún "se armó" para él.
-- Solo reemplaza la función del disparador. No toca datos.

create or replace function public.avisar_por_inscripcion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  ahora_van integer;
  antes_iban integer;
begin
  select * into ev from public.eventos where id = new.evento_id;
  if not found or ev.cancelado then return new; end if;
  ahora_van := public.cupos_ocupados(new.evento_id);
  antes_iban := ahora_van - new.cupos;

  if ahora_van >= ev.minimo and (
       antes_iban < ev.minimo
       or not exists (select 1 from public.avisos a where a.evento_id = ev.id and a.tipo = 'se_armo')
     ) then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'se_armo', ev.id from public.inscripciones i where i.evento_id = ev.id
      union
      select ev.organizador_id, 'se_armo', ev.id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  elsif antes_iban < ev.minimo - 2 and ahora_van >= ev.minimo - 2 then
    insert into public.avisos (perfil_id, tipo, evento_id)
      select i.perfil_id, 'faltan_2', ev.id from public.inscripciones i where i.evento_id = ev.id
      on conflict (perfil_id, evento_id, tipo) do nothing;
  end if;
  return new;
end $$;

revoke execute on function public.avisar_por_inscripcion() from public, anon, authenticated;
