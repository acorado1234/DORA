/**
 * GUARDAR EN MI CALENDARIO (botón): baja el encuentro ya armado como .ics desde /eventos/<id>/calendario.
 * Lo usan la página del encuentro y Mi semana. Quién lo ve lo decide quien lo pone, con
 * puedeGuardarEnCalendario (dominio/calendario.ts); la ruta vuelve a revisarlo.
 */
import { NOTA_CALENDARIO, TEXTO_BOTON_CALENDARIO } from '@/dominio/calendario';
import estilos from './eventos.module.css';
import ui from '../ui/ui.module.css';

export function BotonCalendario({ eventoId, conNota = true }: { eventoId: string; conNota?: boolean }) {
  return (
    <div className={estilos.punto}>
      <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/eventos/${eventoId}/calendario`} download>{TEXTO_BOTON_CALENDARIO}</a>
      {conNota && <p className={ui.nota}>{NOTA_CALENDARIO}</p>}
    </div>
  );
}
