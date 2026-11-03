/**
 * RECUERDOS (reglas): cuándo y cuántas fotos de un encuentro se pueden subir, y dónde se guardan.
 * La base revisa lo mismo (migración 20261103010000_recuerdos.sql): sube solo quien llegó,
 * desde que las ganas terminan hasta 7 días después, máximo 3 por persona y ganas, y nunca
 * en una comunidad de institución. Los archivos van al bucket privado "recuerdos".
 */

import { type EventoParaReglas, terminaEn } from './eventos';

export const DIAS_PARA_SUBIR_RECUERDOS = 7;
export const RECUERDOS_POR_PERSONA = 3;
export const BYTES_MAXIMOS_RECUERDO = 1_048_576;

type EventoParaRecuerdos = Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin' | 'cancelado'> & { esDeInstitucion: boolean };

/** La ventana para subir: desde que terminan hasta 7 días después. */
export function estaEnVentanaDeRecuerdos(e: Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin'>, ahora: Date = new Date()): boolean {
  const desde = terminaEn(e).getTime();
  const hasta = desde + DIAS_PARA_SUBIR_RECUERDOS * 86_400_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}

/** Cuántas fotos más puede subir esta persona (nunca menos de 0). */
export function recuerdosQueQuedan(yaSubidos: number): number {
  return Math.max(0, RECUERDOS_POR_PERSONA - yaSubidos);
}

/** Igual que la base: llegaste, ya terminaron (7 días o menos), no se cancelaron, no son de institución y te quedan fotos. */
export function puedeSubirRecuerdo(e: EventoParaRecuerdos, llegue: boolean, yaSubidos: number, ahora: Date = new Date()): boolean {
  return llegue && !e.cancelado && !e.esDeInstitucion && estaEnVentanaDeRecuerdos(e, ahora) && recuerdosQueQuedan(yaSubidos) > 0;
}

/** Dónde vive la foto en el bucket: <evento>/<persona>/<nombre>.<jpg|webp>. La base exige esta forma. */
export function rutaDeRecuerdo(eventoId: string, perfilId: string, nombre: string, tipo: 'image/jpeg' | 'image/webp'): string {
  const limpio = nombre.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'foto';
  return `${eventoId}/${perfilId}/${limpio}.${tipo === 'image/webp' ? 'webp' : 'jpg'}`;
}
