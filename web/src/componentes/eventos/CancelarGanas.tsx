'use client';
/**
 * CANCELAR UNAS GANAS (s60-2): un enlace discreto abre una hoja que dice a quién se le avisa y pide confirmar.
 * Quien organiza elige uno de 4 motivos; el equipo de DORA solo confirma. Reglas y textos en dominio/cancelar.ts.
 */
import { useActionState, useId, useState } from 'react';
import { cancelarGanasAccion, type EstadoCancelar } from '@/app/(con-sesion)/eventos/acciones';
import { MOTIVOS_PARA_CANCELAR, TEXTO_ENLACE_CANCELAR, TEXTO_ENLACE_CANCELAR_ADMIN, textoAQuienesAvisa } from '@/dominio/cancelar';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoCancelar = {};

type PropsHoja = { eventoId: string; enlace: string; avisa: string; nota?: string; children: React.ReactNode };

function HojaParaCancelar({ eventoId, enlace, avisa, nota, children }: PropsHoja) {
  const [abierta, setAbierta] = useState(false);
  const [{ error }, accion, enviando] = useActionState(cancelarGanasAccion, INICIAL);
  const idHoja = useId();
  return (
    <div className={estilos.conHojaDiscreta}>
      <button type="button" className={estilos.enlaceDiscreto} aria-expanded={abierta} aria-controls={idHoja} onClick={() => setAbierta((a) => !a)}>
        {enlace}
      </button>
      {abierta && (
        <form id={idHoja} action={accion} className={estilos.hojaDiscreta} aria-label={enlace}>
          <input type="hidden" name="eventoId" value={eventoId} />
          {children}
          <p>{avisa}</p>
          {nota && <p className={ui.nota}>{nota}</p>}
          {error && <p className={ui.error} role="alert">{error}</p>}
          <button type="submit" disabled={enviando} className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>{enviando ? 'Cancelando…' : 'Sí, cancelar'}</button>
          <button type="button" disabled={enviando} className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={() => setAbierta(false)}>Mejor no</button>
        </form>
      )}
    </div>
  );
}

type PropsOrganiza = { eventoId: string; cuantasMas: number; conOtroDia: boolean };

export function CancelarMisGanas({ eventoId, cuantasMas, conOtroDia }: PropsOrganiza) {
  return (
    <HojaParaCancelar eventoId={eventoId} enlace={TEXTO_ENLACE_CANCELAR} avisa={textoAQuienesAvisa(cuantasMas)}
      nota={conOtroDia ? 'Después podés proponer otro día.' : undefined}>
      <fieldset className={estilos.motivos}>
        <legend>¿Qué pasó?</legend>
        <div className={estilos.opciones}>
          {MOTIVOS_PARA_CANCELAR.map((m) => (
            <label key={m.id} className={estilos.opcion}><input type="radio" name="motivo" value={m.id} required /><b>{m.texto}</b></label>
          ))}
        </div>
      </fieldset>
    </HojaParaCancelar>
  );
}

export function CancelarComoAdmin({ eventoId }: { eventoId: string }) {
  return (
    <HojaParaCancelar eventoId={eventoId} enlace={TEXTO_ENLACE_CANCELAR_ADMIN} avisa="Les avisamos a quien organiza y a quienes iban. Van a leer que el equipo de DORA lo decidió al revisarlo.">
      <input type="hidden" name="motivo" value="revision" />
    </HojaParaCancelar>
  );
}
