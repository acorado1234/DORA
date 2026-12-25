'use client';
/**
 * LISTA DE HORAS DE DORA (admin): por zona, cada hora ("Sábado 10:00") con el botón para apagarla o encenderla.
 */
import { useActionState } from 'react';
import { cambiarHoraAccion, type EstadoCambiarHora } from '@/app/(con-sesion)/admin/horas/acciones';
import type { HoraDoraGuardada } from '@/datos/horas-dora';
import { horasPorZona, textoDeHoraDora } from '@/dominio/horas-dora';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './horas.module.css';

const INICIAL: EstadoCambiarHora = {};

function FilaHora({ hora }: { hora: HoraDoraGuardada }) {
  const [{ error }, accion, enviando] = useActionState(cambiarHoraAccion, INICIAL);
  const texto = textoDeHoraDora(hora);
  return (
    <li className={estilos.fila} data-activa={hora.activa}>
      <span className={estilos.texto}>{texto}{!hora.activa && <span className={ui.nota}> · apagada</span>}</span>
      <form action={accion}>
        <input type="hidden" name="horaId" value={hora.id} />
        <input type="hidden" name="activa" value={hora.activa ? 'no' : 'si'} />
        <button type="submit" className={`${ui.boton} ${ui.suave}`} disabled={enviando}
          aria-label={`${hora.activa ? 'Apagar' : 'Encender'} ${texto} en ${hora.zona}`}>
          {hora.activa ? 'Apagar' : 'Encender'}
        </button>
      </form>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </li>
  );
}

export function ListaHoras({ horas }: { horas: HoraDoraGuardada[] | null }) {
  if (horas === null) return <div className={ui.tarjeta}><p className={ui.nota}>No pudimos leer las horas. Probá de nuevo en un momento.</p></div>;
  if (horas.length === 0) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Todavía no hay horas de DORA</p>
        <p className={ui.nota}>Agregá aquí abajo las de la primera zona. Pocas y fijas: así la gente coincide.</p>
      </div>
    );
  }
  return (
    <div className={estilos.zonas}>
      {horasPorZona(horas).map((grupo) => (
        <section key={grupo.zona} className={ui.tarjeta} aria-label={grupo.zona}>
          <p className={ui.titulo}>{grupo.zona}</p>
          <ul className={estilos.lista}>
            {grupo.horas.map((h) => <FilaHora key={h.id} hora={h} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}
