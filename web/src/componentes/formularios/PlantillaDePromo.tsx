'use client';
/**
 * PLANTILLA "REENCUENTRO DE PROMO": dos campos (promo y colegio) que arman el nombre de las ganas con un toque.
 * Solo arma el título y pasa a "En persona": el resto del formulario y sus reglas siguen igual.
 * Los campos no tienen name: no viajan al publicar, solo el título armado. Cerrada, no dibuja sus campos
 * (ninguna etiqueta queda escondida en la página).
 * Quién la ve lo decide puedeUsarPlantillaDePromo (dominio/reencuentro-de-promo.ts).
 */
import { useId, useState } from 'react';
import { COLEGIO_MAX, PROMO_MAX, TEXTOS_PROMO, tituloDeReencuentro } from '@/dominio/reencuentro-de-promo';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/eventos/eventos.module.css';

export function PlantillaDePromo({ alUsar }: { alUsar: (titulo: string) => void }) {
  const id = useId();
  const [promo, setPromo] = useState('');
  const [colegio, setColegio] = useState('');
  const [abierta, setAbierta] = useState(false);
  const titulo = tituloDeReencuentro(promo, colegio);
  return (
    <details className={estilos.plantilla} onToggle={(e) => setAbierta(e.currentTarget.open)}>
      <summary>{TEXTOS_PROMO.abrir}</summary>
      {abierta && <>
        <p className={ui.nota}>{TEXTOS_PROMO.nota}</p>
        <div className={ui.dos}>
          <div className={ui.campo}>
            <label className={ui.etiqueta} htmlFor={`${id}-promo`}>{TEXTOS_PROMO.promo}</label>
            <input className={ui.entrada} id={`${id}-promo`} maxLength={PROMO_MAX} placeholder={TEXTOS_PROMO.ejemploPromo}
              value={promo} onChange={(e) => setPromo(e.target.value)} />
          </div>
          <div className={ui.campo}>
            <label className={ui.etiqueta} htmlFor={`${id}-colegio`}>{TEXTOS_PROMO.colegio}</label>
            <input className={ui.entrada} id={`${id}-colegio`} maxLength={COLEGIO_MAX} placeholder={TEXTOS_PROMO.ejemploColegio}
              value={colegio} onChange={(e) => setColegio(e.target.value)} />
          </div>
        </div>
        <button type="button" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} disabled={!titulo} onClick={() => titulo && alUsar(titulo)}>
          {TEXTOS_PROMO.usar}
        </button>
      </>}
    </details>
  );
}
