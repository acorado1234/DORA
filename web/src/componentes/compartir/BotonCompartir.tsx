'use client';
/**
 * BOTÓN COMPARTIR: abre la hoja del teléfono con el texto y el enlace de DORA. Si el teléfono no la tiene
 * (o falla), es un enlace normal a WhatsApp con el mismo mensaje, así sirve aunque no cargue el JavaScript.
 * Cerrar la hoja no hace nada. Reglas en dominio/compartir.ts.
 */
import type { MouseEvent, ReactNode } from 'react';
import { datosParaCompartir, debeIrAWhatsApp, enlaceDeRespaldo, formaDeCompartir } from '@/dominio/compartir';

type Props = { texto: string; className: string; children: ReactNode };

function puedeCompartirNativo(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export function BotonCompartir({ texto, className, children }: Props) {
  const respaldo = enlaceDeRespaldo(texto);

  async function compartir(e: MouseEvent<HTMLAnchorElement>) {
    if (formaDeCompartir(puedeCompartirNativo()) !== 'nativo') return;
    e.preventDefault();
    try {
      await navigator.share(datosParaCompartir(texto));
    } catch (error) {
      if (debeIrAWhatsApp((error as { name?: string } | null)?.name ?? '')) window.open(respaldo, '_blank', 'noopener,noreferrer');
    }
  }

  return (
    <a className={className} href={respaldo} target="_blank" rel="noopener noreferrer" onClick={compartir}>
      {children}
    </a>
  );
}
