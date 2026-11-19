'use client';
/**
 * ENLACE PARA LA BIO: quien creó la comunidad copia su enlace público para Instagram o TikTok
 * y descarga su QR (para una historia, un afiche o la mesa del encuentro). El enlace abre sin cuenta.
 */
import { useState } from 'react';
import estilos from './comunidades.module.css';
import ui from '../ui/ui.module.css';

export function EnlaceParaBio({ enlace, qr, archivo }: { enlace: string; qr: string; archivo: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <section className={ui.tarjeta} aria-labelledby="enlace-para-bio">
      <h2 id="enlace-para-bio" className={estilos.seccionTitulo}>Enlace para la bio</h2>
      <p className={ui.nota}>Ponelo en Instagram o TikTok: quien lo toca ve la comunidad y lo que viene, aunque no tenga cuenta.</p>
      <p className={estilos.enlaceBio}>{enlace}</p>
      <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} onClick={copiar}>
        {copiado ? 'Enlace copiado' : 'Copiar enlace'}
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL hecha en el servidor; next/image no aporta nada aquí */}
      <img className={estilos.qr} src={qr} alt="QR de la comunidad" width={168} height={168} />
      <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={qr} download={archivo}>Descargar QR</a>
    </section>
  );
}
