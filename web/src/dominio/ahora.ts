/**
 * AHORA (reglas): en qué momento está tu encuentro de hoy y cuál es la acción de ese momento
 * (ítem s29-1, parte sin SQL). La tarjeta "Ahora" de Inicio y Mi semana muestra UNA acción grande:
 *   antes       (de 2 h a 1 h antes)                 → Cómo llegar
 *   en camino   (de 1 h a 30 min antes)              → Voy en camino
 *   en la ventana (la misma de "Ya llegué")          → Ya llegué
 *   por cerrar  (la de "¿Se quedan más?", dominio/cierre.ts) → Me quiero ir, al lado de "¿Se quedan más?"
 *   después     (1 h desde que toca "¿Ya estás en casa?") → ¿Ya estás en casa?
 * "Por cerrar" va antes que la ventana: cerca del final, lo que toca es saber que se puede ir o seguir.
 * Mientras el encuentro pasa (fuera de esos momentos) no hay tarjeta: el teléfono se guarda. Solo en persona y nunca si se canceló. Las horas son instantes reales
 * (Guatemala no cambia de hora), así que no hay conversión de zona aquí.
 */

import { estaPorCerrar } from './cierre';
import { estadoEvento, estaPublicada, terminaEn, type EventoParaReglas } from './eventos';
import { MINUTOS_ANTES_DE_LLEGAR, MINUTOS_PARA_YA_EN_CASA, estaEnVentanaDeLlegada } from './llegadas';
import { TEXTO_ENLACE_SALIR } from './me-quiero-ir';

export const MINUTOS_ANTES_PARA_AHORA = 120;
export const MINUTOS_ANTES_PARA_EN_CAMINO = 60;
export const MINUTOS_DE_TARJETA_DESPUES = 60;

export type MomentoDelEncuentro = 'antes' | 'en camino' | 'en la ventana' | 'por cerrar' | 'después';

export type EncuentroParaAhora = {
  iniciaEn: Date;
  duracionMin: number;
  modalidad: 'presencial' | 'virtual';
  cancelado: boolean;
};

/** La acción grande de cada momento. */
export const ACCION_DEL_MOMENTO: Record<MomentoDelEncuentro, string> = {
  antes: 'Cómo llegar',
  'en camino': 'Voy en camino',
  'en la ventana': 'Ya llegué',
  'por cerrar': TEXTO_ENLACE_SALIR,
  después: '¿Ya estás en casa?',
};

/** Minutos que faltan para que empiece (negativo si ya empezó). */
function minutosParaEmpezar(e: EncuentroParaAhora, ahora: Date): number {
  return (e.iniciaEn.getTime() - ahora.getTime()) / 60_000;
}

/** De 30 min a 90 min después del fin: la hora en que ya toca preguntar "¿Ya estás en casa?". */
function estaEnHoraDeCasa(e: EncuentroParaAhora, ahora: Date): boolean {
  const desde = terminaEn(e).getTime() + MINUTOS_PARA_YA_EN_CASA * 60_000;
  const hasta = desde + MINUTOS_DE_TARJETA_DESPUES * 60_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}

/** En qué momento está el encuentro, o null si no toca tarjeta. */
export function momentoDelEncuentro(ahora: Date, e: EncuentroParaAhora): MomentoDelEncuentro | null {
  if (e.cancelado || e.modalidad !== 'presencial') return null;
  if (estaEnHoraDeCasa(e, ahora)) return 'después';
  if (estaPorCerrar(e, ahora)) return 'por cerrar';
  if (estaEnVentanaDeLlegada(e.iniciaEn, ahora)) return 'en la ventana';
  const faltan = minutosParaEmpezar(e, ahora);
  if (faltan > MINUTOS_ANTES_DE_LLEGAR && faltan <= MINUTOS_ANTES_PARA_EN_CAMINO) return 'en camino';
  if (faltan > MINUTOS_ANTES_PARA_EN_CAMINO && faltan <= MINUTOS_ANTES_PARA_AHORA) return 'antes';
  return null;
}

/**
 * Con varios encuentros, el de la tarjeta: entre los que tienen momento, el que empieza más cerca
 * de ahora (antes o después). Si empatan, el que empieza primero.
 */
export function encuentroDeAhora<T extends EncuentroParaAhora>(
  ahora: Date,
  encuentros: T[],
): { encuentro: T; momento: MomentoDelEncuentro } | null {
  const conMomento = encuentros
    .map((encuentro) => ({ encuentro, momento: momentoDelEncuentro(ahora, encuentro) }))
    .filter((x): x is { encuentro: T; momento: MomentoDelEncuentro } => x.momento !== null);
  if (conMomento.length === 0) return null;
  const distancia = (e: T) => Math.abs(minutosParaEmpezar(e, ahora));
  return conMomento.reduce((mejor, x) => {
    const d = distancia(x.encuentro) - distancia(mejor.encuentro);
    if (d < 0) return x;
    if (d === 0 && x.encuentro.iniciaEn < mejor.encuentro.iniciaEn) return x;
    return mejor;
  });
}

const ARMADAS = new Set(['confirmado', 'lleno', 'realizado']);

/**
 * Las ganas que pueden ir en "Ahora": publicadas y que se armaron, por pasar o recién terminadas
 * (las terminadas, para "¿Ya estás en casa?"). Las que no llegaron al mínimo nunca.
 */
export function candidatosParaAhora<T extends EventoParaReglas & { revision: string }>(eventos: T[], ahora: Date): T[] {
  return eventos.filter((e) => estaPublicada(e.revision) && ARMADAS.has(estadoEvento(e, ahora)));
}

/** "Ya van 5 de 8" (o "Ya van 5" si no hay tope). */
export function textoYaVan(van: number, maximo: number | null): string {
  return maximo ? `Ya van ${van} de ${maximo}` : `Ya van ${van}`;
}
