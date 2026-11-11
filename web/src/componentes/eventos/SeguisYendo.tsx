'use client';
/**
 * ¿SEGUÍS YENDO?: el día antes de un presencial, quien se apuntó contesta con un toque.
 * "Sí, voy" confirma; "No puedo" libera el lugar con un gracias. Sale en Avisos y en la página
 * de las ganas. Ya contestado, queda resuelto y no vuelve a preguntar.
 */
import { useActionState } from 'react';
import { seguisYendoAccion, type EstadoSeguisYendo } from '@/app/(con-sesion)/eventos/acciones';
import type { RespuestaSeguisYendo } from '@/dominio/confirmaciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoSeguisYendo = {};

export function SeguisYendo({ eventoId, respuesta }: { eventoId: string; respuesta: Exclude<RespuestaSeguisYendo, 'no_voy'> }) {
  const [{ error }, accion, enviando] = useActionState(seguisYendoAccion, INICIAL);
  if (respuesta === 'voy') return <p className={estilos.confirmaste}>✓ Confirmaste que vas</p>;
  return (
    <form action={accion} className={estilos.repetimos} aria-label="¿Seguís yendo?">
      <input type="hidden" name="eventoId" value={eventoId} />
      <p className={estilos.repetimosTitulo}>¿Seguís yendo mañana?</p>
      <div className={ui.dos}>
        <button type="submit" name="respuesta" value="si" disabled={enviando} className={`${ui.boton} ${ui.primario}`}>Sí, voy</button>
        <button type="submit" name="respuesta" value="no" disabled={enviando} className={`${ui.boton} ${ui.suave}`}>No puedo</button>
      </div>
      <p className={ui.nota}>Si no podés, avisar ahora le sirve al grupo.</p>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
