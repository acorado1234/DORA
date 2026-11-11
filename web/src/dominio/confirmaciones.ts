/**
 * ¿SEGUÍS YENDO? (reglas): el día antes de un presencial, DORA le pregunta a cada persona
 * apuntada si sigue yendo. Quien no contesta NO se saca: solo se cuenta aparte, y ese
 * conteo lo ve únicamente quien organiza. La base crea los avisos
 * (migración 20261111010000_seguis_yendo.sql); aquí van la ventana y el resumen.
 */

/** La pregunta sale entre 18 y 30 horas antes: "mañana", con tiempo para avisar si no. */
export const VENTANA_CONFIRMACION_HORAS = { desde: 18, hasta: 30 } as const;

export type EventoPorConfirmar = { modalidad: 'presencial' | 'virtual'; iniciaEn: Date; cancelado: boolean };

export function tocaPedirConfirmacion(evento: EventoPorConfirmar, ahora: Date): boolean {
  if (evento.modalidad !== 'presencial' || evento.cancelado) return false;
  const horasQueFaltan = (evento.iniciaEn.getTime() - ahora.getTime()) / 3_600_000;
  return horasQueFaltan >= VENTANA_CONFIRMACION_HORAS.desde && horasQueFaltan <= VENTANA_CONFIRMACION_HORAS.hasta;
}

export type Confirmacion = { confirmadoEn: Date | null };

export function resumenConfirmaciones(inscripciones: Confirmacion[]): { confirmados: number; sinResponder: number } {
  const confirmados = inscripciones.filter((i) => i.confirmadoEn !== null).length;
  return { confirmados, sinResponder: inscripciones.length - confirmados };
}
