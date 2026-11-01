'use client';
/**
 * ¿TODO BIEN?: después de unas ganas en persona, cada quien contesta en privado
 * "Todo bien" o "Algo no estuvo bien" (con un detalle opcional). Solo lo lee el equipo
 * de DORA: nunca quien organiza ni el grupo.
 */
import { useActionState, useState } from 'react';
import { todoBienAccion, type EstadoTodoBien } from '@/app/(con-sesion)/eventos/acciones';
import { DETALLE_TODO_BIEN_MAX } from '@/dominio/llegadas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoTodoBien = {};

type Respuesta = { bien: boolean; detalle: string | null } | null;

export function TodoBien({ eventoId, titulo, respuesta }: { eventoId: string; titulo?: string; respuesta: Respuesta }) {
  const [contando, setContando] = useState(false);
  const [{ error }, accion, enviando] = useActionState(async (previo: EstadoTodoBien, formulario: FormData) => {
    const resultado = await todoBienAccion(previo, formulario);
    if (!resultado.error) setContando(false);
    return resultado;
  }, INICIAL);
  const pregunta = titulo ? `¿Todo bien en ${titulo}?` : '¿Todo bien?';

  if (respuesta?.bien === false && !contando) {
    return (
      <div className={estilos.repetimos} aria-label="¿Todo bien?">
        <p className={estilos.repetimosTitulo}>{pregunta}</p>
        <p className={ui.nota}>Gracias por contarnos. Una persona de DORA lo lee. Si es una emergencia, llamá al 110.</p>
      </div>
    );
  }

  return (
    <form action={accion} className={estilos.repetimos} aria-label="¿Todo bien?">
      <input type="hidden" name="eventoId" value={eventoId} />
      <p className={estilos.repetimosTitulo}>{pregunta}</p>
      {contando ? (
        <>
          <input type="hidden" name="bien" value="no" />
          <label className={ui.etiqueta} htmlFor={`detalle-${eventoId}`}>¿Qué pasó? (opcional)</label>
          <textarea className={ui.entrada} id={`detalle-${eventoId}`} name="detalle" rows={3} maxLength={DETALLE_TODO_BIEN_MAX}
            defaultValue={respuesta?.detalle ?? ''} aria-invalid={!!error} />
          <p className={ui.nota}>Si es una emergencia, llamá al 110.</p>
          <div className={ui.dos}>
            <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={() => setContando(false)} disabled={enviando}>Volver</button>
            <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={enviando}>{enviando ? 'Mandando…' : 'Mandar'}</button>
          </div>
        </>
      ) : (
        <div className={ui.dos}>
          <button type="submit" name="bien" value="si" aria-pressed={respuesta?.bien === true} disabled={enviando}
            className={`${ui.boton} ${respuesta?.bien === true ? ui.primario : ui.suave}`}>Todo bien</button>
          <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={() => setContando(true)} disabled={enviando}>Algo no estuvo bien</button>
        </div>
      )}
      <p className={ui.nota}>Solo lo lee el equipo de DORA. Nadie del grupo lo ve.</p>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
