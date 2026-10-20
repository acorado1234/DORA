/**
 * EVENTOS (reglas): en qué estado está un evento según sus inscritos y la hora.
 * Es la misma regla del prototipo (datos/eventos.js), ahora tipada y probada.
 *
 *   despegando → todavía no llega al mínimo y falta para la decisión
 *   confirmado → llegó al mínimo: se hace (y acepta tardíos hasta ultimaInscripcion)
 *   lleno      → llegó al máximo de cupos
 *   apagado    → llegó la hora de la decisión (cierraEn) o terminó sin llegar al mínimo
 *   realizado  → terminó habiendo llegado al mínimo
 *   cancelado  → lo canceló quien organiza
 *
 * Las reglas de fuego (docs/SEGURIDAD.md) también las cumple la base:
 * migraciones 20261020160000_reglas_de_fuego_eventos.sql y 20261020190000_decision_24h_y_tardios.sql.
 */

import { NACE } from './catalogos';

/** Todo arranca con 5: ningún evento se crea con un mínimo menor (igual a la base). */
export const MINIMO_EVENTO = NACE;

/** Un presencial decide si se hace (llegó o no al mínimo) al menos estas horas antes de empezar. */
export const HORAS_DECISION_PRESENCIAL = 24;

/** Si ya llegó al mínimo, a un presencial se suma gente hasta esta cantidad de minutos antes (a un virtual, hasta que empieza). */
export const MINUTOS_ULTIMA_INSCRIPCION_PRESENCIAL = 60;

export type EstadoEvento = 'despegando' | 'confirmado' | 'lleno' | 'apagado' | 'realizado' | 'cancelado';

export type EventoParaReglas = {
  modalidad: 'presencial' | 'virtual';
  iniciaEn: Date;
  duracionMin: number;
  /** Hora de la decisión: si a esta hora no llegó al mínimo, se apaga. */
  cierraEn: Date;
  minimo: number;
  maximo: number | null;
  cancelado: boolean;
  /** Suma de cupos de todas las inscripciones (una persona puede apartar varios). */
  inscritos: number;
};

export function terminaEn(e: Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin'>): Date {
  return new Date(e.iniciaEn.getTime() + e.duracionMin * 60_000);
}

export function estadoEvento(e: EventoParaReglas, ahora: Date = new Date()): EstadoEvento {
  if (e.cancelado) return 'cancelado';
  const llegoAlMinimo = e.inscritos >= e.minimo;
  if (ahora > terminaEn(e)) return llegoAlMinimo ? 'realizado' : 'apagado';
  if (llegoAlMinimo) return e.maximo !== null && e.inscritos >= e.maximo ? 'lleno' : 'confirmado';
  if (ahora > e.cierraEn) return 'apagado';
  return 'despegando';
}

/** Un evento "vivo" todavía acepta o espera gente. */
export function estaVivo(estado: EstadoEvento): boolean {
  return estado === 'despegando' || estado === 'confirmado' || estado === 'lleno';
}

/** Hasta qué hora se puede sumar alguien a un evento que ya llegó a su mínimo (igual a la base). */
export function ultimaInscripcion(e: Pick<EventoParaReglas, 'modalidad' | 'iniciaEn'>): Date {
  const margen = e.modalidad === 'presencial' ? MINUTOS_ULTIMA_INSCRIPCION_PRESENCIAL * 60_000 : 0;
  return new Date(e.iniciaEn.getTime() - margen);
}

/** ¿Se puede inscribir alguien más? Antes de la decisión, sí; después, solo si ya llegó al mínimo. */
export function aceptaInscripciones(e: EventoParaReglas, ahora: Date = new Date()): boolean {
  const estado = estadoEvento(e, ahora);
  if (estado === 'despegando') return true;
  return estado === 'confirmado' && ahora <= ultimaInscripcion(e);
}

/** Cuántos faltan para llegar al mínimo (0 si ya llegó). */
export function faltanParaDespegar(e: Pick<EventoParaReglas, 'minimo' | 'inscritos'>): number {
  return Math.max(0, e.minimo - e.inscritos);
}

/** Lo más tarde que puede ser la decisión de un presencial que empieza a esta hora. */
export function decisionMasTardePresencial(iniciaEn: Date): Date {
  return new Date(iniciaEn.getTime() - HORAS_DECISION_PRESENCIAL * 3_600_000);
}
