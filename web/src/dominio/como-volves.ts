/**
 * CÓMO VOLVÉS (reglas, s80-1): el tramo de la puerta del lugar al transporte. Cerca del final, a quien ya marcó
 * "Ya llegué", la tarjeta "Ahora" le pregunta cómo vuelve y le da un consejo de una frase según lo que toque.
 * Nada se guarda ni se pide ubicación: la elección vive solo en la pantalla. Después toma la posta "¿Ya estás en casa?".
 *   ventana: desde 30 min antes del fin hasta que empieza "¿Ya estás en casa?" (30 min después del fin, dominio/llegadas.ts).
 */

import { terminaEn } from './eventos';
import { MINUTOS_PARA_YA_EN_CASA } from './llegadas';

export const MINUTOS_ANTES_DEL_FIN_PARA_VOLVER = 30;

export const TITULO_COMO_VOLVES = 'Cómo volvés';

export type ComoVuelvo = 'carro' | 'me recogen' | 'uber o taxi';

/** Los 3 toques, en orden, con su etiqueta y su consejo de una frase. */
export const FORMAS_DE_VOLVER: readonly { forma: ComoVuelvo; etiqueta: string; consejo: string }[] = [
  { forma: 'carro', etiqueta: 'Mi carro', consejo: 'Salí con alguien hasta el parqueo.' },
  { forma: 'me recogen', etiqueta: 'Me recogen', consejo: 'Esperá adentro hasta que llegue tu persona.' },
  { forma: 'uber o taxi', etiqueta: 'Uber o taxi', consejo: 'Pedilo desde adentro, esperá adentro y mandá la placa a tu contacto de confianza.' },
];

/** Solo con "Uber o taxi" sale además "Avisar a alguien de confianza" (para mandar la placa). */
export function llevaAvisoDeConfianza(forma: ComoVuelvo): boolean {
  return forma === 'uber o taxi';
}

type EncuentroParaVolver = { iniciaEn: Date; duracionMin: number; modalidad: string; cancelado: boolean };

/** "Cómo volvés" solo en persona, sin cancelar, a quien ya llegó y dentro de su ventana (bordes: incluye el inicio, no el fin). */
export function mostrarComoVolves(e: EncuentroParaVolver, ahora: Date, llegue: boolean): boolean {
  if (!llegue || e.cancelado || e.modalidad !== 'presencial') return false;
  const fin = terminaEn(e).getTime();
  const desde = fin - MINUTOS_ANTES_DEL_FIN_PARA_VOLVER * 60_000;
  const hasta = fin + MINUTOS_PARA_YA_EN_CASA * 60_000;
  return ahora.getTime() >= desde && ahora.getTime() < hasta;
}
