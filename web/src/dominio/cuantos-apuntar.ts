/**
 * CON 8 LLEGAN 5 (reglas): cuánta gente conviene apuntar para que lleguen de verdad las que hacen falta.
 * Siempre falta alguien: "se armó" con 5 apuntadas no es "pasó" con 5 llegadas. Con la tasa de llegada
 * (apuntadas contra "Ya llegué" verificados) DORA le dice a quien organiza a cuántas apuntar.
 * Nunca baja el mínimo según riesgo (dominio/minimos.ts): solo ayuda a juntar suficientes.
 * Con pocos encuentros de ese tipo usa una tasa fija prudente y lo dice. Solo tasas agregadas:
 * nunca datos de personas ni rankings. Lo ve solo quien organiza, mientras las ganas no hayan empezado.
 */
import type { EventoParaReglas } from './eventos';

/** De cada 10 apuntadas suelen llegar 6: la tasa prudente mientras no haya historia suficiente. */
export const TASA_PRUDENTE = 0.6;
/** Con menos encuentros que estos del mismo tipo, la tasa medida todavía es ruido. */
export const ENCUENTROS_PARA_MEDIR = 10;
/** Aunque la gente llegue mucho, DORA siempre deja margen: nunca cuenta con más de 9 de cada 10. */
export const TASA_MAXIMA = 0.9;
/** Aunque llegue poca, DORA no pide apuntar más del triple: mejor ofrecer otro día que exigir. */
export const TASA_MINIMA = 1 / 3;

export const NOTA_TASA_PRUDENTE = 'Cuenta aproximada: de cada 10 apuntados suelen llegar 6.';

/** Lo que ya pasó en encuentros del mismo tipo (presencial entre desconocidos, entre conocidos, virtual). */
export type HistoriaDeLlegadas = {
  encuentros: number;
  apuntados: number;
  llegadasVerificadas: number;
};

export type TasaDeLlegada = { tasa: number; esPrudente: boolean };

/** La tasa con la que se calcula: la medida si ya hay historia suficiente (con margen), si no, la prudente. */
export function tasaDeLlegada(historia?: HistoriaDeLlegadas | null): TasaDeLlegada {
  if (!historia || historia.encuentros < ENCUENTROS_PARA_MEDIR || historia.apuntados <= 0) {
    return { tasa: TASA_PRUDENTE, esPrudente: true };
  }
  const medida = historia.llegadasVerificadas / historia.apuntados;
  return { tasa: Math.min(TASA_MAXIMA, Math.max(TASA_MINIMA, medida)), esPrudente: false };
}

/** A cuántas apuntar para que lleguen `minimo` con buena chance. Redondea hacia arriba y nunca da menos que el mínimo. */
export function cuantosApuntar(minimo: number, tasa: number = TASA_PRUDENTE): number {
  const necesarias = Math.ceil(minimo / tasa - 1e-9);
  return Math.max(minimo, necesarias);
}

/** Cuántas faltan para llegar a la cuenta (0 si ya están). */
export function faltanParaLaCuenta(minimo: number, apuntados: number, tasa: number = TASA_PRUDENTE): number {
  return Math.max(0, cuantosApuntar(minimo, tasa) - apuntados);
}

/** La frase para quien organiza: de ayuda, nunca de exigencia. */
export function textoCuantosApuntar(minimo: number, apuntados: number, tasa: number = TASA_PRUDENTE): string {
  const meta = cuantosApuntar(minimo, tasa);
  const faltan = faltanParaLaCuenta(minimo, apuntados, tasa);
  const base = `Con ${meta} apuntados es muy probable que lleguen ${minimo}.`;
  if (faltan === 0) return `${base} Ya los tenés.`;
  return `${base} ${faltan === 1 ? 'Falta 1' : `Faltan ${faltan}`}.`;
}

/** true solo para quien organiza unas ganas que no están canceladas y todavía no empezaron. */
export function puedeVerCuantosApuntar(
  e: Pick<EventoParaReglas, 'iniciaEn' | 'cancelado'>,
  esOrganizador: boolean,
  ahora: Date = new Date(),
): boolean {
  return esOrganizador && !e.cancelado && ahora < e.iniciaEn;
}

export type LineaCuantosApuntar = { texto: string; nota: string | null };

/** Lo que ve quien organiza en sus ganas: la frase y, si la cuenta es aproximada, la nota que lo dice. null si no le toca verla. */
export function lineaCuantosApuntar(
  e: Pick<EventoParaReglas, 'iniciaEn' | 'cancelado' | 'minimo' | 'inscritos'>,
  esOrganizador: boolean,
  historia: HistoriaDeLlegadas | null = null,
  ahora: Date = new Date(),
): LineaCuantosApuntar | null {
  if (!puedeVerCuantosApuntar(e, esOrganizador, ahora)) return null;
  const { tasa, esPrudente } = tasaDeLlegada(historia);
  return { texto: textoCuantosApuntar(e.minimo, e.inscritos, tasa), nota: esPrudente ? NOTA_TASA_PRUDENTE : null };
}
