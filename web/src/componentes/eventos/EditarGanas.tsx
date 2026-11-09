'use client';
/**
 * EDITAR GANAS (quien organiza): cambia el nombre y de qué se trata. Fecha, lugar y mínimo
 * no se editan: quien se sumó dijo sí a eso. Los números escritos se guardan ocultos.
 */
import { useActionState, useState } from 'react';
import { editarGanasAccion, type EstadoEditarGanas } from '@/app/(con-sesion)/eventos/acciones';
import { DESCRIPCION_EVENTO_MAX, TITULO_EVENTO_MAX } from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoEditarGanas = {};

export function EditarGanas({ eventoId, titulo, descripcion }: { eventoId: string; titulo: string; descripcion: string | null }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, accion, guardando] = useActionState(async (previo: EstadoEditarGanas, formulario: FormData) => {
    const resultado = await editarGanasAccion(previo, formulario);
    if (resultado.guardado) setAbierto(false);
    return resultado;
  }, INICIAL);

  if (!abierto) {
    return (
      <div className={estilos.punto}>
        <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={() => setAbierto(true)}>Editar</button>
        {estado.guardado && <p className={ui.nota} role="status">Listo, ya lo ven así quienes se sumaron.</p>}
      </div>
    );
  }

  const { errores = {}, general } = estado;
  return (
    <form action={accion} className={estilos.editarGanas} aria-label="Editar las ganas">
      <input type="hidden" name="eventoId" value={eventoId} />
      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="tituloGanas">Qué</label>
        <input className={ui.entrada} id="tituloGanas" name="titulo" maxLength={TITULO_EVENTO_MAX} defaultValue={titulo}
          aria-invalid={!!errores.titulo} required />
        {errores.titulo && <p className={ui.error} role="alert">{errores.titulo}</p>}
      </div>
      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="descripcionGanas">De qué se trata</label>
        <textarea className={ui.entrada} id="descripcionGanas" name="descripcion" rows={4} maxLength={DESCRIPCION_EVENTO_MAX}
          defaultValue={descripcion ?? ''} aria-invalid={!!errores.descripcion} />
        {errores.descripcion && <p className={ui.error} role="alert">{errores.descripcion}</p>}
      </div>
      <p className={ui.nota}>El día, la hora y el lugar se quedan como están: quienes se sumaron dijeron sí a eso.</p>
      {general && <p className={ui.error} role="alert">{general}</p>}
      <div className={estilos.editarFila}>
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={() => setAbierto(false)}>Cancelar</button>
        <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}
