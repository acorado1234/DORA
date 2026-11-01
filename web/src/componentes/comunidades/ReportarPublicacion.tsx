'use client';
/**
 * REPORTAR UNA PUBLICACIÓN: un "Reportar" discreto que abre los motivos.
 * Con 3 personas que la reportan, se oculta sola hasta que el equipo de DORA la revisa.
 * Nadie ve quién reportó, salvo ese equipo.
 */
import { useActionState, useState } from 'react';
import { reportarAccion, type EstadoReportar } from '@/app/(con-sesion)/comunidades/acciones';
import { MOTIVOS_REPORTE } from '@/dominio/publicaciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './nacimiento.module.css';

const INICIAL: EstadoReportar = {};

export function ReportarPublicacion({ publicacionId }: { publicacionId: string }) {
  const [abierto, setAbierto] = useState(false);
  const [{ error, enviado }, accion, enviando] = useActionState(reportarAccion, INICIAL);

  if (enviado) return <p className={ui.nota} role="status">Gracias. El equipo de DORA lo revisa.</p>;
  if (!abierto) {
    return <button type="button" className={estilos.reportar} onClick={() => setAbierto(true)}>Reportar</button>;
  }
  return (
    <form action={accion} className={estilos.reporte} aria-label="Reportar publicación">
      <input type="hidden" name="publicacionId" value={publicacionId} />
      <fieldset className={estilos.motivos}>
        <legend className={ui.etiqueta}>¿Por qué?</legend>
        {MOTIVOS_REPORTE.map((m) => (
          <label key={m.id} className={estilos.motivo}>
            <input type="radio" name="motivo" value={m.id} required /> {m.texto}
          </label>
        ))}
      </fieldset>
      <div className={ui.dos}>
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={() => setAbierto(false)} disabled={enviando}>Cancelar</button>
        <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={enviando}>{enviando ? 'Mandando…' : 'Reportar'}</button>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
