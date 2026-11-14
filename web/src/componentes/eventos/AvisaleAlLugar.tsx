'use client';
/**
 * AVISALE AL LUGAR: quien organiza unas ganas ya armadas le manda al café o parque un mensaje listo
 * ("somos 6 de DORA…") por WhatsApp, o lo copia. Solo cantidad, día, hora y lugar; DORA no guarda nada.
 */
import { useState } from 'react';
import { enlaceWhatsApp } from '@/dominio/enlaces';
import estilos from './eventos.module.css';
import ui from '../ui/ui.module.css';

export function AvisaleAlLugar({ texto }: { texto: string }) {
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
      <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={enlaceWhatsApp(texto)} target="_blank" rel="noopener noreferrer">
        Avisale al lugar
      </a>
      <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={copiar}>
        {copiado ? 'Texto copiado' : 'Copiar texto'}
      </button>
      <p className={ui.nota}>Ya se armó: pediles que les guarden una mesa. Sale cuántos son, el día y la hora; nunca nombres.</p>
    </div>
  );
}
