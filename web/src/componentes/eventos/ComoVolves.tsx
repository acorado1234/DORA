'use client';
/**
 * CÓMO VOLVÉS (s80-1): en la tarjeta "Ahora", cerca del final y solo para quien ya llegó, 3 toques
 * (Mi carro, Me recogen, Uber o taxi) y el consejo de una frase del que toque. Con "Uber o taxi" sale además
 * "Avisar a alguien de confianza" (el mismo de AvisarConfianza), para mandar la placa. La elección vive solo en
 * esta pantalla: no se guarda ni se pide ubicación. Reglas y textos en dominio/como-volves.ts.
 */
import { useState } from 'react';
import { AvisarConfianza } from './AvisarConfianza';
import { FORMAS_DE_VOLVER, TITULO_COMO_VOLVES, llevaAvisoDeConfianza, type ComoVuelvo } from '@/dominio/como-volves';
import estilos from './eventos.module.css';

/** Para el aviso de "Uber o taxi": el WhatsApp para su contacto de confianza y si ya comparte su enlace. */
export type AvisoParaVolver = { eventoId: string; enlaceContacto: string | null; compartiendo: boolean };

export function ComoVolves({ eventoId, enlaceContacto, compartiendo }: AvisoParaVolver) {
  const [elegida, setElegida] = useState<ComoVuelvo | null>(null);
  const consejo = FORMAS_DE_VOLVER.find((f) => f.forma === elegida)?.consejo ?? null;
  return (
    <fieldset className={estilos.comoVolves}>
      <legend>{TITULO_COMO_VOLVES}</legend>
      <div className={estilos.tresToques}>
        {FORMAS_DE_VOLVER.map(({ forma, etiqueta }) => (
          <button key={forma} type="button" className={estilos.horaDora} aria-pressed={elegida === forma} onClick={() => setElegida(forma)}>
            {etiqueta}
          </button>
        ))}
      </div>
      {consejo && <p role="status">{consejo}</p>}
      {elegida && llevaAvisoDeConfianza(elegida) && enlaceContacto && (
        <AvisarConfianza eventoId={eventoId} enlace={enlaceContacto} compartiendo={compartiendo} etiqueta="Avisar a alguien de confianza" />
      )}
    </fieldset>
  );
}
