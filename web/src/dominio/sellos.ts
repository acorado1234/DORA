/**
 * SELLOS (reglas): "Tu sello" (s28-1). Cada "Ya llegué" deja un sello en la colección de la persona.
 * No agrega datos: sale de `llegadas` (+ el título, la fecha y el lugar de esas ganas).
 * El n.º N es la posición de ese encuentro entre los que la persona llegó, por fecha del encuentro.
 * "Verificado" sale solo de la llegada verificada por el teléfono (c02). Sin rankings, rachas ni metas.
 */

import { fechaCorta } from './eventos';

export type LlegadaParaSello = { eventoId: string; titulo: string; lugar: string | null; iniciaEn: Date; verificada: boolean };
export type Sello = LlegadaParaSello & { numero: number };

/** Numera por fecha del encuentro (el más viejo es el n.º 1) y devuelve del más nuevo al más viejo. */
export function armarSellos(llegadas: LlegadaParaSello[]): Sello[] {
  const viejasPrimero = [...llegadas].sort((a, b) => a.iniciaEn.getTime() - b.iniciaEn.getTime() || a.eventoId.localeCompare(b.eventoId));
  return viejasPrimero.map((l, i) => ({ ...l, numero: i + 1 })).reverse();
}

/** El número del sello de unas ganas; null si no llegó. */
export function numeroDeSello(sellos: Sello[], eventoId: string): number | null {
  return sellos.find((s) => s.eventoId === eventoId)?.numero ?? null;
}

export function textoSello(numero: number): string {
  return `Sello n.º ${numero}`;
}

/** Lo que ve quien acaba de tocar "Ya llegué" (si todavía no se ve su sello, solo "Ya llegaste"). */
export function textoLlegaste(numero: number | null): string {
  return numero === null ? 'Ya llegaste' : `Llegaste. ${textoSello(numero)}`;
}

/** "Biblioteca · sáb 21 nov · 18:30", y "sin verificar" si el teléfono no lo confirmó. */
export function detalleDeSello(s: Sello): string {
  const partes = [s.lugar, fechaCorta(s.iniciaEn)].filter((p): p is string => !!p);
  if (!s.verificada) partes.push('sin verificar');
  return partes.join(' · ');
}

export const SELLOS_VACIO = { titulo: 'Tus sellos', texto: 'Tu primer sello te espera en tu primer encuentro.' } as const;
