'use client';
/**
 * VOY EN CAMINO: en el encuentro armado, de 2 h antes a 1 h después de la hora, quien confirmó avisa con un toque
 * ("Voy en camino", "Llego un poco tarde", "No encuentro el lugar"). Sin campo de texto ni mensajes privados.
 * El toque elegido queda marcado y se puede cambiar. A quien está apuntada: solo cuántos; a quien organiza: la lista
 * con nombre e inicial. "No encuentro el lugar" abre aquí mismo lo que ayuda a encontrarse (children: punto, señas,
 * Cómo llegar). Reglas en dominio/en-camino.ts.
 */
import { useActionState, type ReactNode } from 'react';
import { enCaminoAccion, type EstadoEnCaminoAccion } from '@/app/(con-sesion)/eventos/acciones';
import { BOTONES_EN_CAMINO, ESTADOS_EN_CAMINO, NOTAS_EN_CAMINO, type EstadoEnCamino } from '@/dominio/en-camino';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoEnCaminoAccion = {};

type Props = {
  eventoId: string;
  puedeAvisar: boolean;
  miEstado: EstadoEnCamino | null;
  resumen: string | null;
  lista: string[];
  children?: ReactNode;
};

export function EnCamino({ eventoId, puedeAvisar, miEstado, resumen, lista, children }: Props) {
  const [{ error }, accion, enviando] = useActionState(enCaminoAccion, INICIAL);
  if (!puedeAvisar && !resumen && lista.length === 0) return null;
  return (
    <section className={estilos.enCamino} aria-label="En camino">
      {puedeAvisar && (
        <form action={accion} className={estilos.enCaminoBotones}>
          <input type="hidden" name="eventoId" value={eventoId} />
          {ESTADOS_EN_CAMINO.map((estado) => (
            <button key={estado} type="submit" name="estado" value={estado} aria-pressed={miEstado === estado} disabled={enviando}
              className={`${ui.boton} ${ui.bloque} ${miEstado === estado ? ui.primario : ui.suave}`}>
              {BOTONES_EN_CAMINO[estado]}
            </button>
          ))}
          <p className={ui.nota}>{NOTAS_EN_CAMINO[miEstado ?? 'ninguno']}</p>
          {error && <p className={ui.error} role="alert">{error}</p>}
        </form>
      )}
      {puedeAvisar && miEstado === 'perdido' && children}
      {resumen && <p className={estilos.enCaminoResumen}>{resumen}</p>}
      {lista.length > 0 && (
        <ul className={estilos.senas} aria-label="Quiénes avisaron">
          {lista.map((linea) => <li key={linea}>{linea}</li>)}
        </ul>
      )}
    </section>
  );
}
