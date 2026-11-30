/**
 * ¿SE QUEDAN MÁS? (reglas): el momento de cierre de un encuentro.
 * Cerca del final, la tarjeta "Ahora" dice que quien quiera sigue y quien no, se va sin explicar.
 * Nada se guarda: no hay "Me quedo" ni conteo, así nadie se siente presionado a quedarse.
 * La pantalla (línea en la tarjeta "Ahora", al lado de "Me quiero ir") va en su propio cambio.
 */

import { terminaEn, type EventoParaReglas } from './eventos';

export const MINUTOS_ANTES_DEL_CIERRE = 10;
export const MINUTOS_DESPUES_DEL_CIERRE = 60;

export const TEXTO_SE_QUEDAN_MAS = '¿Se quedan más? Quien quiera sigue; quien no, se va sin explicar.';

/** Desde 10 min antes del final hasta 1 h después (bordes incluidos). */
export function estaPorCerrar(
  e: Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin'>,
  ahora: Date = new Date(),
): boolean {
  const fin = terminaEn(e).getTime();
  const desde = fin - MINUTOS_ANTES_DEL_CIERRE * 60_000;
  const hasta = fin + MINUTOS_DESPUES_DEL_CIERRE * 60_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}
