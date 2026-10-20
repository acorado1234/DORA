-- =====================================================================
-- Eventos: dos plazos distintos (decisión de Adrián, 20 oct 2026).
--
--   · Decisión: `cierra_en` es la hora en que el evento tiene que llegar a
--     su mínimo. En un presencial es al menos 24 h antes de empezar (antes
--     eran 48 h). Si a esa hora no llegó, queda "apagado" solo.
--   · Tardíos: si el evento YA llegó a su mínimo, se puede sumar gente
--     después de `cierra_en`, mientras haya cupo: hasta 1 h antes en un
--     presencial y hasta que empiece en uno virtual. Un evento que no llegó
--     a su mínimo no acepta a nadie después de la decisión.
--
-- La regla de fuego no cambia: nadie llega a un grupo de menos de 5.
-- Cambia una restricción (más flexible) y la función de inscripción.
-- No toca datos. Segura de correr en vivo.
-- =====================================================================

alter table public.eventos drop constraint eventos_presencial_cierra_48h;
alter table public.eventos
  add constraint eventos_presencial_decide_24h check (modalidad <> 'presencial' or cierra_en <= inicia_en - interval '24 hours') not valid;

comment on column public.eventos.cierra_en is 'Hora de la decisión: si no llegó a su mínimo, se apaga. Si llegó, todavía acepta tardíos hasta public.ultima_inscripcion().';

-- Hasta qué hora se puede sumar alguien a un evento que ya llegó a su mínimo.
create or replace function public.ultima_inscripcion(p_modalidad text, p_inicia timestamptz) returns timestamptz
  language sql immutable as $$
  select case when p_modalidad = 'presencial' then p_inicia - interval '1 hour' else p_inicia end
$$;

create or replace function public.validar_inscripcion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  ocupados integer;
begin
  select * into ev from public.eventos where id = new.evento_id for update;
  if not found then raise exception 'El evento no existe.'; end if;
  if ev.revision not in ('no_requiere','aprobada') then raise exception 'Este evento todavía no está publicado.'; end if;
  if ev.cancelado then raise exception 'El evento fue cancelado.'; end if;

  select coalesce(sum(cupos), 0) into ocupados from public.inscripciones
    where evento_id = new.evento_id and perfil_id <> new.perfil_id;

  if now() > ev.cierra_en then
    if public.cupos_ocupados(ev.id) < ev.minimo then
      raise exception 'La inscripción ya cerró: el evento no llegó a su mínimo.';
    end if;
    if now() > public.ultima_inscripcion(ev.modalidad, ev.inicia_en) then
      raise exception 'La inscripción ya cerró.';
    end if;
  end if;

  if ev.maximo is not null and ocupados + new.cupos > ev.maximo then
    raise exception 'Ya no hay cupos suficientes.';
  end if;
  return new;
end $$;
