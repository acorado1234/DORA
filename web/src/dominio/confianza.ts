/**
 * CONFIANZA (reglas): "Quién arma esto" (s57-1). Lo que ve quien llega por un enlace antes del "Yo también":
 * en qué se apoya el encuentro, nunca quién lo arma. Solo hechos que se pueden comprobar, sin promesas.
 * Los números salen de confianza_publica_ganas() y vienen vacíos con menos de 3 llegadas.
 */
import type { Modalidad } from './eventos';

export type ConfianzaDeGanas = { modalidad: Modalidad; revisadoEste: boolean; encuentros: number | null; llegaron: number | null };

/** Las frases, en orden. Vacía si no hay nada que decir (virtual de alguien sin historia). */
export function lineasDeConfianza({ modalidad, revisadoEste, encuentros, llegaron }: ConfianzaDeGanas): string[] {
  const lineas: string[] = [];
  if (modalidad === 'presencial') {
    lineas.push('Es en un lugar público del catálogo de DORA.');
    if (revisadoEste) lineas.push('Una persona de DORA revisó este encuentro antes de abrirlo.');
  }
  if (encuentros && llegaron) lineas.push(`Quien lo arma ya juntó gente ${textoVeces(encuentros)}: llegaron ${llegaron} personas.`);
  return lineas;
}

function textoVeces(veces: number): string {
  return veces === 1 ? '1 vez' : `${veces} veces`;
}
