'use client';
/** INTENTAR DE NUEVO: vuelve a pedir la página. Si ya hay internet, se sigue donde estaba. */
import ui from '@/componentes/ui/ui.module.css';

export function BotonReintentar() {
  return (
    <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="button" onClick={() => window.location.reload()}>
      Intentar de nuevo
    </button>
  );
}
