/**
 * PANEL DE LA COMUNIDAD: la convocatoria real de una comunidad en 3 cifras (se apuntaron,
 * llegaron y volvieron). Como en el cuaderno, de 1 a 2 se dice "pocas" para que nadie se
 * pueda reconocer, y entonces no hay porcentaje de llegada.
 */
import { cifraDelCuaderno, MINIMO_PARA_CONTAR } from './cuaderno';
import { tasaDeLlegada } from './eventos';

export type ConteosPanel = { apuntados: number; llegaron: number; volvieron: number };
export type CifraPanel = { nombre: string; cifra: string };

/** Las 3 cifras grandes del panel, en orden. */
export function cifrasDelPanel(c: ConteosPanel): CifraPanel[] {
  return [
    { nombre: 'Se apuntaron', cifra: cifraDelCuaderno(c.apuntados) },
    { nombre: 'Llegaron', cifra: cifraDelCuaderno(c.llegaron) },
    { nombre: 'Volvieron', cifra: cifraDelCuaderno(c.volvieron) },
  ];
}

/** Qué parte de quienes se apuntaron llegó (0 a 100), o null si alguna cifra es "pocas" o cero. */
export function tasaDelPanel(c: ConteosPanel): number | null {
  if (c.apuntados < MINIMO_PARA_CONTAR || c.llegaron < MINIMO_PARA_CONTAR) return null;
  return tasaDeLlegada(c.llegaron, c.apuntados);
}

/** El título: en una comunidad de creador, "Tu convocatoria". */
export function tituloDelPanel(deCreador: boolean): string {
  return deCreador ? 'Tu convocatoria' : 'Panel de la comunidad';
}
