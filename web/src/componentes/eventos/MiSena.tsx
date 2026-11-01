'use client';
/**
 * MI SEÑA: una línea para que el grupo me encuentre ("camisa roja, mochila verde").
 * Las demás personas apuntadas la ven solo cerca de la hora. Sin fotos ni teléfonos.
 */
import { useActionState } from 'react';
import { guardarSenaAccion, type EstadoSena } from '@/app/(con-sesion)/eventos/acciones';
import { SENA_MAX } from '@/dominio/llegadas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoSena = {};

export function MiSena({ eventoId, actual }: { eventoId: string; actual: string | null }) {
  const [{ error, guardada }, accion, guardando] = useActionState(guardarSenaAccion, INICIAL);
  return (
    <form action={accion} className={estilos.punto}>
      <input type="hidden" name="eventoId" value={eventoId} />
      <label className={ui.etiqueta} htmlFor="sena">Tu seña (opcional)</label>
      <div className={estilos.puntoFila}>
        <input className={ui.entrada} id="sena" name="sena" maxLength={SENA_MAX} placeholder="Ej. camisa roja, mochila verde"
          defaultValue={actual ?? ''} aria-invalid={!!error} />
        <button type="submit" className={`${ui.boton} ${ui.suave}`} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
      <p className={ui.nota}>{guardada && !error ? 'Listo.' : 'La ven quienes van, solo cerca de la hora.'}</p>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
