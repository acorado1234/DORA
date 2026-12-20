'use client';
/**
 * EDITAR GANAS (quien organiza): cambia el nombre y de qué se trata. Fecha, lugar y mínimo
 * no se editan: quien se sumó dijo sí a eso. Los números escritos se guardan ocultos.
 */
import { useActionState, useState } from 'react';
import { editarGanasAccion, type EstadoEditarGanas } from '@/app/(con-sesion)/eventos/acciones';
import { DESCRIPCION_EVENTO_MAX, TITULO_EVENTO_MAX } from '@/dominio/eventos';
import { Fallo, useCampos } from '@/componentes/formularios/campos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoEditarGanas = {};

type Props = {
  eventoId: string; titulo: string; descripcion: string | null;
  /** Una persona de DORA ya leyó este texto: si cambia, lo vuelve a leer. */
  revisada: boolean;
};

export function EditarGanas({ eventoId, titulo, descripcion, revisada }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [estado, accion, guardando] = useActionState(async (previo: EstadoEditarGanas, formulario: FormData) => {
    const resultado = await editarGanasAccion(previo, formulario);
    if (resultado.guardado) setAbierto(false);
    return resultado;
  }, INICIAL);
  const { errores = {}, general } = estado;
  const { idDe, idDelFallo, campo } = useCampos(errores);

  if (!abierto) {
    return (
      <div className={estilos.punto}>
        <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={() => setAbierto(true)}>Editar</button>
        {estado.guardado && <p className={ui.nota} role="status">Listo, ya lo ven así quienes se sumaron.</p>}
      </div>
    );
  }

  return (
    <form action={accion} className={estilos.editarGanas} aria-label="Editar las ganas">
      <input type="hidden" name="eventoId" value={eventoId} />
      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('titulo')}>Qué</label>
        <input className={ui.entrada} {...campo('titulo')} maxLength={TITULO_EVENTO_MAX} defaultValue={titulo} required />
        <Fallo id={idDelFallo('titulo')} texto={errores.titulo} alerta />
      </div>
      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('descripcion')}>De qué se trata</label>
        <textarea className={ui.entrada} {...campo('descripcion')} rows={4} maxLength={DESCRIPCION_EVENTO_MAX}
          defaultValue={descripcion ?? ''} />
        <Fallo id={idDelFallo('descripcion')} texto={errores.descripcion} alerta />
      </div>
      <p className={ui.nota}>El día, la hora y el lugar se quedan como están: quienes se sumaron dijeron sí a eso.</p>
      {revisada && <p className={ui.nota}>Si cambiás el texto, una persona de DORA lo vuelve a leer. Tus ganas siguen abiertas.</p>}
      {general && <p className={ui.error} role="alert">{general}</p>}
      <div className={estilos.editarFila}>
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={() => setAbierto(false)}>Cancelar</button>
        <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}
