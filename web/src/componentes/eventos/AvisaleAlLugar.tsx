'use client';
/**
 * AVISALE AL LUGAR: quien organiza unas ganas ya armadas le manda al café o parque un mensaje listo
 * ("somos 6 de DORA…") por WhatsApp, o lo copia. Solo cantidad, día, hora y lugar; nunca nombres.
 * El WhatsApp lleva un enlace de un solo encuentro para que el lugar confirme con un toque (s25-2).
 */
import { useState } from 'react';
import { avisarAlLugarAccion } from '@/app/(con-sesion)/eventos/acciones';
import { BotonEnviar } from '../ui/BotonEnviar';
import estilos from './eventos.module.css';
import ui from '../ui/ui.module.css';

export function AvisaleAlLugar({ eventoId, texto }: { eventoId: string; texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className={estilos.punto} role="group" aria-label="Avisale al lugar">
      <form action={avisarAlLugarAccion}>
        <input type="hidden" name="eventoId" value={eventoId} />
        <input type="hidden" name="texto" value={texto} />
        <BotonEnviar className={`${ui.boton} ${ui.suave} ${ui.bloque}`}>Avisale al lugar</BotonEnviar>
      </form>
      <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={copiar}>
        {copiado ? 'Texto copiado' : 'Copiar texto'}
      </button>
      <p className={ui.nota}>Pediles que les guarden una mesa. El mensaje lleva un enlace para que el lugar confirme con un toque; nunca nombres.</p>
    </div>
  );
}
