/**
 * RECIÉN LLEGUÉ (/recien-llegue): para quien llega solo a la U o a la capital.
 * De las ganas que se están armando, elige pocas (2 o 3) para no abrumar: solo presenciales
 * (un café de una hora en un lugar del catálogo), las de la zona pedida primero y, dentro de eso, las más próximas.
 */
import { esDeTuZona } from './zonas';

/** Cuántas ganas se muestran como mucho. */
export const GANAS_PARA_RECIEN_LLEGADOS = 3;

export type GanasParaRecienLlegado = { dia: string; zona: string | null; modalidad: 'presencial' | 'virtual' };

/** Las 2 o 3 ganas para quien recién llegó. `zona` es la que pidió (?zona=), o null. */
export function ganasParaRecienLlegado<G extends GanasParaRecienLlegado>(ganas: G[], zona: string | null): G[] {
  return ganas
    .filter((g) => g.modalidad === 'presencial')
    .map((g, orden) => ({ g, orden, deSuZona: esDeTuZona(g.zona, zona) }))
    .sort((a, b) => Number(b.deSuZona) - Number(a.deSuZona) || a.g.dia.localeCompare(b.g.dia) || a.orden - b.orden)
    .slice(0, GANAS_PARA_RECIEN_LLEGADOS)
    .map(({ g }) => g);
}
