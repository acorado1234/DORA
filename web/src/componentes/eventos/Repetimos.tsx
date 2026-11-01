'use client';
/**
 * ¿REPETIMOS?: después de unas ganas, quienes llegaron dicen "Repetimos" o "Esta vez no".
 * El voto se puede cambiar. Nadie ve quién dijo qué; quien organiza solo ve cuántos.
 */
import { useActionState } from 'react';
import { repetirAccion, type EstadoRepetir } from '@/app/(con-sesion)/eventos/acciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoRepetir = {};

export function Repetimos({ eventoId, voto }: { eventoId: string; voto: boolean | null }) {
  const [{ error }, accion, enviando] = useActionState(repetirAccion, INICIAL);
  return (
    <form action={accion} className={estilos.repetimos} aria-label="¿Repetimos?">
      <input type="hidden" name="eventoId" value={eventoId} />
      <p className={estilos.repetimosTitulo}>¿Repetimos?</p>
      <div className={ui.dos}>
        <button type="submit" name="quiere" value="si" aria-pressed={voto === true} disabled={enviando}
          className={`${ui.boton} ${voto === true ? ui.primario : ui.suave}`}>Repetimos</button>
        <button type="submit" name="quiere" value="no" aria-pressed={voto === false} disabled={enviando}
          className={`${ui.boton} ${voto === false ? ui.primario : ui.suave}`}>Esta vez no</button>
      </div>
      {voto === true && <p className={ui.nota}>Listo. Si se juntan varias personas, se arma otra vez.</p>}
      {voto === false && <p className={ui.nota}>Te avisamos si lo armamos otra vez.</p>}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
