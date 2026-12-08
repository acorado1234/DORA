'use client';
/**
 * FORMULARIO "HAY MESA" (admin): una mesa que un lugar aprobado le guarda a DORA.
 * Lugar (solo aprobados y activos), día, hora, cupo (5 a 20) y una nota corta.
 * Después aparecerá en "Ideas para esta semana" (s36-2).
 */
import { useActionState } from 'react';
import { agregarHuecoAccion, type EstadoAgregarHueco } from '@/app/(con-sesion)/admin/lugares/acciones';
import type { Lugar } from '@/datos/lugares';
import { CUPO_HUECO_MAX, NOTA_HUECO_DE_SIEMPRE, NOTA_HUECO_MAX } from '@/dominio/huecos';
import { MINIMO_DESCONOCIDOS } from '@/dominio/minimos';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoAgregarHueco = {};

export function FormularioHueco({ lugares }: { lugares: Lugar[] }) {
  const [{ datos, error, agregado }, accion, guardando] = useActionState(agregarHuecoAccion, INICIAL);
  if (lugares.length === 0) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Hay mesa</p>
        <p className={ui.nota}>Para guardar una mesa, primero tiene que haber un lugar aprobado y encendido en el catálogo.</p>
      </div>
    );
  }
  // Al guardar, el formulario vuelve a empezar vacío; con un aviso, vuelve con el lugar elegido
  // (React limpia el formulario tras la acción y un <select> solo toma su valor al montarse).
  return (
    <form key={agregado ?? `nueva-${datos?.lugarId ?? ''}`} action={accion} className={ui.tarjeta} aria-label="Guardar una mesa" noValidate>
      <div>
        <p className={ui.titulo}>Hay mesa</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Una mesa que un lugar te guardó para DORA. Va a salir como idea para esa semana.</p>
      </div>
      {agregado && <p className={ui.exito} role="status">Listo: la mesa en {agregado} ya está guardada.</p>}

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="hueco-lugar">Lugar</label>
        <select className={ui.entrada} id="hueco-lugar" name="lugarId" defaultValue={datos?.lugarId ?? ''}>
          <option value="" disabled>Elegí</option>
          {lugares.map((l) => <option key={l.id} value={l.id}>{l.nombre}{l.zona ? ` · ${l.zona}` : ''}</option>)}
        </select>
      </div>

      <div className={ui.dos}>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="hueco-fecha">Día</label>
          <input className={ui.entrada} id="hueco-fecha" name="fecha" type="date" defaultValue={datos?.fecha} />
        </div>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="hueco-hora">Hora</label>
          <input className={ui.entrada} id="hueco-hora" name="hora" type="time" defaultValue={datos?.hora} />
        </div>
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="hueco-cupo">Cupo</label>
        <input className={ui.entrada} id="hueco-cupo" name="cupo" type="number" inputMode="numeric"
          min={MINIMO_DESCONOCIDOS} max={CUPO_HUECO_MAX} defaultValue={datos?.cupo ?? String(MINIMO_DESCONOCIDOS)} />
        <p className={ui.nota}>De {MINIMO_DESCONOCIDOS} a {CUPO_HUECO_MAX} personas.</p>
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="hueco-nota">Nota (opcional)</label>
        <input className={ui.entrada} id="hueco-nota" name="nota" maxLength={NOTA_HUECO_MAX}
          placeholder={NOTA_HUECO_DE_SIEMPRE} defaultValue={datos?.nota} />
      </div>

      {error && <p className={ui.error} role="alert">{error}</p>}
      <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} disabled={guardando}>
        {guardando ? 'Guardando…' : 'Guardar la mesa'}
      </button>
    </form>
  );
}
