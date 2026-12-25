'use client';
/**
 * FORMULARIO DE HORA DE DORA (admin): agregar una hora fija a una zona (zona de la lista, día y hora de Guatemala).
 */
import { useActionState } from 'react';
import { crearHoraAccion, type EstadoCrearHora } from '@/app/(con-sesion)/admin/horas/acciones';
import { DIAS_DE_LA_SEMANA } from '@/dominio/horas-dora';
import { ZONAS } from '@/dominio/zonas';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoCrearHora = { errores: {} };

export function FormularioHora() {
  const [{ errores, datos, general, creada }, accion, guardando] = useActionState(crearHoraAccion, INICIAL);
  return (
    <form key={creada ?? `nueva-${datos?.zona ?? ''}`} action={accion} className={ui.tarjeta} aria-label="Agregar una hora de DORA" noValidate>
      <div>
        <p className={ui.titulo}>Agregar una hora</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Hora de Guatemala. Se repite cada semana.</p>
      </div>
      {creada && <p className={ui.exito} role="status">Listo: {creada} ya es hora de DORA.</p>}

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="hora-zona">Zona</label>
        <select className={ui.entrada} id="hora-zona" name="zona" defaultValue={datos?.zona ?? ''} aria-invalid={Boolean(errores.zona)}>
          <option value="" disabled>Elegí</option>
          {ZONAS.map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
        {errores.zona && <p className={ui.error}>{errores.zona}</p>}
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="hora-dia">Día</label>
        <select className={ui.entrada} id="hora-dia" name="diaSemana" defaultValue={datos && datos.diaSemana >= 0 ? String(datos.diaSemana) : ''}
          aria-invalid={Boolean(errores.diaSemana)}>
          <option value="" disabled>Elegí</option>
          {DIAS_DE_LA_SEMANA.map((d, i) => <option key={d} value={i}>{d}</option>)}
        </select>
        {errores.diaSemana && <p className={ui.error}>{errores.diaSemana}</p>}
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="hora-hora">Hora</label>
        <input className={ui.entrada} id="hora-hora" name="hora" type="time" step={60} defaultValue={datos?.hora} aria-invalid={Boolean(errores.hora)} />
        {errores.hora && <p className={ui.error}>{errores.hora}</p>}
      </div>

      {general && <p className={ui.error} role="alert">{general}</p>}
      <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} disabled={guardando}>
        {guardando ? 'Guardando…' : 'Agregar la hora'}
      </button>
    </form>
  );
}
