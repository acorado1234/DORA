/**
 * CÓMO LLEGAR: en la tarjeta del encuentro, quien va abre el lugar del catálogo en Maps o Waze con un toque.
 * Sin coordenadas, solo Maps (busca nombre y dirección). No pide ubicación ni calcula la salida:
 * solo recuerda salir con tiempo. Reglas en dominio/como-llegar.ts.
 */
import { enlacesParaLlegar, NOTA_COMO_LLEGAR, TEXTO_ABRIR_EN_MAPS, TEXTO_ABRIR_EN_WAZE, type LugarParaLlegar } from '@/dominio/como-llegar';
import estilos from './eventos.module.css';
import ui from '../ui/ui.module.css';

export function ComoLlegar({ lugar }: { lugar: LugarParaLlegar }) {
  const { maps, waze } = enlacesParaLlegar(lugar);
  return (
    <div className={estilos.punto} role="group" aria-label="Cómo llegar">
      <div className={estilos.dosBotones}>
        <a className={`${ui.boton} ${ui.suave}`} href={maps} target="_blank" rel="noopener noreferrer">{TEXTO_ABRIR_EN_MAPS}</a>
        {waze && <a className={`${ui.boton} ${ui.suave}`} href={waze} target="_blank" rel="noopener noreferrer">{TEXTO_ABRIR_EN_WAZE}</a>}
      </div>
      <p className={ui.nota}>{NOTA_COMO_LLEGAR}</p>
    </div>
  );
}
