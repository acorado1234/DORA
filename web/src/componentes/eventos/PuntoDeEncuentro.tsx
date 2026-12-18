'use client';
/**
 * PUNTO DE ENCUENTRO (quien organiza): una línea para que el grupo se encuentre fácil.
 * Solo la ven quienes se sumaron. Se guarda sin números de teléfono.
 */
import { useActionState } from 'react';
import { guardarPuntoAccion, type EstadoPunto } from '@/app/(con-sesion)/eventos/acciones';
import { PUNTO_ENCUENTRO_MAX } from '@/dominio/eventos';
import { Fallo, useCampos } from '@/componentes/formularios/campos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoPunto = {};

export function EditarPuntoDeEncuentro({ eventoId, actual }: { eventoId: string; actual: string | null }) {
  const [{ error, guardado }, accion, guardando] = useActionState(guardarPuntoAccion, INICIAL);
  const { idDe, idDelFallo, campo } = useCampos({ puntoEncuentro: error });
  return (
    <form action={accion} className={estilos.punto}>
      <input type="hidden" name="eventoId" value={eventoId} />
      <label className={ui.etiqueta} htmlFor={idDe('puntoEncuentro')}>Punto de encuentro</label>
      <div className={estilos.puntoFila}>
        <input className={ui.entrada} {...campo('puntoEncuentro')} maxLength={PUNTO_ENCUENTRO_MAX}
          placeholder="Ej. En la entrada, mesa con el tablero amarillo" defaultValue={actual ?? ''} />
        <button type="submit" className={`${ui.boton} ${ui.suave}`} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
      <p className={ui.nota}>{guardado && !error ? 'Listo, ya lo ven quienes se sumaron.' : 'Solo lo ven quienes se suman.'}</p>
      <Fallo id={idDelFallo('puntoEncuentro')} texto={error} alerta />
    </form>
  );
}
