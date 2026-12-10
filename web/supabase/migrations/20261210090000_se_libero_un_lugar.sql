-- =====================================================================
-- s47-1 · SE LIBERÓ UN LUGAR (1/2, base).
-- Solo reemplaza funciones y agrega una columna al final de la vista: no toca datos.
--
-- Antes: si unas ganas ya se habían armado y después de la decisión (cierra_en)
-- alguien decía "No puedo", quedaban bajo el mínimo y nadie más podía entrar:
-- se apagaban solas. Ahora, si ya hubo "Se armó" (aviso se_armo), otra persona
-- puede tomar ese lugar hasta la última inscripción (presencial: 1 h antes).
-- Unas ganas que NUNCA se armaron siguen cerrando en la decisión.
-- Lo demás de validar_inscripcion() queda igual (cuenta borrada, revisión,
-- cancelado, máximo). Bloqueos, edad y colegio siguen en sus propios triggers.
-- =====================================================================

-- ¿Estas ganas ya se armaron alguna vez? Lo dice el aviso "se_armo" (que solo ve
-- cada destinatario), por eso es security definer y solo responde sí o no.
create or replace function public.se_armo(p_evento uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.avisos where evento_id = p_evento and tipo = 'se_armo')
$$;

create or replace function public.validar_inscripcion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  ev public.eventos%rowtype;
  ocupados integer;
begin
  -- Mover una inscripción pasada a la sombra de una cuenta borrada no es inscribirse.
  if tg_op = 'UPDATE' and new.evento_id = old.evento_id and new.cupos = old.cupos then
    return new;
  end if;

  select * into ev from public.eventos where id = new.evento_id for update;
  if not found then raise exception 'El evento no existe.'; end if;
  if ev.revision not in ('no_requiere','aprobada') then raise exception 'Este evento todavía no está publicado.'; end if;
  if ev.cancelado then raise exception 'El evento fue cancelado.'; end if;

  select coalesce(sum(cupos), 0) into ocupados from public.inscripciones
    where evento_id = new.evento_id and perfil_id <> new.perfil_id;

  if now() > ev.cierra_en then
    if public.cupos_ocupados(ev.id) < public.minimo_efectivo(ev.id) and not public.se_armo(ev.id) then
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

-- La pantalla necesita saber si se armó para mostrar "Falta 1" en vez de "apagado".
create or replace view public.eventos_resumen with (security_invoker = true) as
  select e.id, e.comunidad_id, e.organizador_id, e.titulo, e.descripcion, e.area, e.modalidad, e.lugar,
         e.publico, e.edad_minima, e.inicia_en, e.duracion_min, e.cierra_en, e.minimo, e.maximo,
         e.cancelado, e.creado,
         public.cupos_ocupados(e.id) as inscritos,
         e.lugar_id, e.revision, e.proposito,
         public.minimo_efectivo(e.id) as minimo_efectivo,
         e.costo,
         public.se_armo(e.id) as se_armo
  from public.eventos e;
