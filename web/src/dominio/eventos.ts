/**
 * EVENTOS (reglas): en qué estado está un evento según sus inscritos y la hora.
 * Es la misma regla del prototipo (datos/eventos.js), ahora tipada y probada.
 *
 *   despegando → todavía no llega al mínimo y la inscripción sigue abierta
 *   confirmado → llegó al mínimo: se hace
 *   lleno      → llegó al máximo de cupos
 *   apagado    → cerró la inscripción (o terminó) sin llegar al mínimo
 *   realizado  → terminó habiendo llegado al mínimo
 *   cancelado  → lo canceló quien organiza
 */

export type EstadoEvento = 'despegando' | 'confirmado' | 'lleno' | 'apagado' | 'realizado' | 'cancelado';

export type EventoParaReglas = {
  iniciaEn: Date;
  duracionMin: number;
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

/** ¿Se puede inscribir alguien más? */
export function aceptaInscripciones(e: EventoParaReglas, ahora: Date = new Date()): boolean {
  const estado = estadoEvento(e, ahora);
  return (estado === 'despegando' || estado === 'confirmado') && ahora <= e.cierraEn;
}

/** Cuántos faltan para llegar al mínimo (0 si ya llegó). */
export function faltanParaDespegar(e: Pick<EventoParaReglas, 'minimo' | 'inscritos'>): number {
  return Math.max(0, e.minimo - e.inscritos);
}
