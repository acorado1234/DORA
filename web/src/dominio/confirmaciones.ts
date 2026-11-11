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

/**
 * La pregunta se contesta desde que sale hasta que empiezan, en un presencial vigente.
 * Pasada la hora ya no tiene sentido preguntar.
 */
export function sePuedeContestar(evento: EventoPorConfirmar, ahora: Date): boolean {
  if (evento.modalidad !== 'presencial' || evento.cancelado) return false;
  const horasQueFaltan = (evento.iniciaEn.getTime() - ahora.getTime()) / 3_600_000;
  return horasQueFaltan > 0 && horasQueFaltan <= VENTANA_CONFIRMACION_HORAS.hasta;
}

/** Lo que dijo la persona: sin fila = ya no está apuntada (dijo "No puedo" o se salió). */
export type RespuestaSeguisYendo = 'pendiente' | 'voy' | 'no_voy';

export function respuestaSeguisYendo(miFila: Confirmacion | null): RespuestaSeguisYendo {
  if (!miFila) return 'no_voy';
  return miFila.confirmadoEn ? 'voy' : 'pendiente';
}

/** Solo para quien organiza: "2 confirmados · 3 sin responder". Sin nombres de quién no contestó. */
export function textoConfirmaciones(resumen: { confirmados: number; sinResponder: number }): string {
  const confirmados = resumen.confirmados === 1 ? '1 confirmado' : `${resumen.confirmados} confirmados`;
  return resumen.sinResponder === 0 ? `${confirmados} · todos contestaron` : `${confirmados} · ${resumen.sinResponder} sin responder`;
}

/** Decir "No puedo" a tiempo es lo bueno: nunca un castigo. */
export const TEXTO_GRACIAS_POR_AVISAR = 'Gracias por avisar a tiempo: así los demás se pueden organizar.';
