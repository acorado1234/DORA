'use client';
/**
 * TODO EN TU CALENDARIO (s39-2): el renglón chico de Mi semana para suscribirse al calendario de DORA.
 * "Agregar" abre webcal://…/calendario/<clave>.ics en la app de calendario del teléfono;
 * "Cambiar enlace" pide una clave nueva y avisa que la vieja ya no sirve.
 * Quién lo ve lo decide la página con mostrarTodoEnCalendario (dominio/calendario.ts).
 */
import { useActionState } from 'react';
import { cambiarEnlaceCalendarioAccion, type EstadoCambiarEnlace } from '@/app/(con-sesion)/semana/acciones';
import { TEXTOS_TODO_EN_CALENDARIO as T } from '@/dominio/calendario';
import estilos from './eventos.module.css';
import ui from '../ui/ui.module.css';

const INICIAL: EstadoCambiarEnlace = {};

export function TodoEnCalendario({ enlace }: { enlace: string }) {
  const [{ mensaje, error }, cambiar, cambiando] = useActionState(cambiarEnlaceCalendarioAccion, INICIAL);
  return (
    <section className={ui.tarjeta} aria-label={T.titulo}>
      <h2 className={ui.titulo}>{T.titulo}</h2>
      <p className={ui.nota}>{T.texto}</p>
      <div className={estilos.acciones}>
        <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={enlace}>{T.agregar}</a>
        <form action={cambiar}>
          <button className={`${ui.boton} ${ui.suave} ${ui.bloque}`} type="submit" disabled={cambiando}>{T.cambiar}</button>
        </form>
      </div>
      <p className={ui.nota} role="status">{error ?? mensaje ?? T.nota}</p>
    </section>
  );
}
