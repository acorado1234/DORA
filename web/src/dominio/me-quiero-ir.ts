/**
 * ME QUIERO IR (reglas): la salida temprana de un encuentro (ítem s30-1, parte sin SQL).
 * Un enlace chico y neutro, solo para quien está inscrita y solo mientras el encuentro pasa.
 * Tres opciones: irse tranquila, avisar a su contacto de confianza (mensaje que ella misma manda)
 * o llamar al 110. Nadie del grupo se entera: la salida la ven solo la persona y el equipo.
 * La base revisará lo mismo cuando llegue su migración (salida temprana, con RLS).
 */

import { MINUTOS_ANTES_DE_LLEGAR } from './llegadas';
import { terminaEn } from './eventos';

export type EncuentroParaSalir = { iniciaEn: Date; duracionMin: number; cancelado: boolean; modalidad: string };

/** Desde 30 min antes (cuando ya se puede decir "Ya llegué") hasta que el encuentro termina. Bordes incluidos. */
export function estaEnVentanaParaSalir(e: Pick<EncuentroParaSalir, 'iniciaEn' | 'duracionMin'>, ahora: Date = new Date()): boolean {
  const desde = e.iniciaEn.getTime() - MINUTOS_ANTES_DE_LLEGAR * 60_000;
  return ahora.getTime() >= desde && ahora.getTime() <= terminaEn(e).getTime();
}

/** "Me quiero ir" aparece solo en persona, sin cancelar, para quien está inscrita y dentro de la ventana. */
export function puedeSalir(ahora: Date, e: EncuentroParaSalir, inscrita: boolean): boolean {
  return inscrita && !e.cancelado && e.modalidad === 'presencial' && estaEnVentanaParaSalir(e, ahora);
}

export type QuienMira = 'la_persona' | 'equipo' | 'organiza' | 'otra_inscrita';

/** La salida es privada: solo la ve quien se fue y el equipo de DORA. Nunca quien organiza ni el grupo. */
export function puedeVerSalida(quien: QuienMira): boolean {
  return quien === 'la_persona' || quien === 'equipo';
}

export const OPCIONES_PARA_IRSE = ['todo_bien', 'contacto', 'emergencia'] as const;
export type OpcionParaIrse = (typeof OPCIONES_PARA_IRSE)[number];

/** Lo que dice cada opción de la hoja. */
export const TEXTOS_PARA_IRSE: Record<OpcionParaIrse, string> = {
  todo_bien: 'Me voy, todo bien',
  contacto: 'Avisar a mi contacto de confianza',
  emergencia: 'Es una emergencia',
};

export const TEXTO_ENLACE_SALIR = 'Me quiero ir';
export const FRASE_PARA_IRSE = 'Te podés ir cuando quieras. Un encuentro nunca se le debe a nadie.';
export const VERDAD_EMERGENCIA = 'DORA no es un servicio de emergencia: llamá al 110.';
export const ENLACE_EMERGENCIA = 'tel:110';
export const TEXTO_YA_TE_FUISTE = 'Avisaste que te fuiste. Nadie del grupo se entera. Andá con calma.';

/** Solo "Me voy, todo bien" guarda la salida; las otras dos abren WhatsApp o el teléfono sin guardar nada. */
export function guardaSalida(opcion: OpcionParaIrse): boolean {
  return opcion === 'todo_bien';
}

/** ¿Es una opción válida? (para leer lo que venga de un formulario sin confiar en él). */
export function esOpcionParaIrse(valor: unknown): valor is OpcionParaIrse {
  return typeof valor === 'string' && (OPCIONES_PARA_IRSE as readonly string[]).includes(valor);
}

/** En /admin/cuidado, el equipo ve las salidas tempranas de estos últimos días. */
export const DIAS_DE_SALIDAS_EN_CUIDADO = 14;

export type SalidaParaCuidado = {
  eventoId: string; titulo: string; iniciaEn: Date; duracionMin: number; nombre: string; creada: Date;
};

/** Las de los últimos 14 días, la más nueva primero. */
export function salidasRecientes(salidas: readonly SalidaParaCuidado[], ahora: Date = new Date()): SalidaParaCuidado[] {
  const desde = ahora.getTime() - DIAS_DE_SALIDAS_EN_CUIDADO * 24 * 3_600_000;
  return salidas.filter((s) => s.creada.getTime() >= desde).sort((a, b) => b.creada.getTime() - a.creada.getTime());
}

/** "Se fue 50 min antes del final", "1 h 10 min antes", "al final" (si avisó ya terminando). */
export function textoCuandoSeFue(s: Pick<SalidaParaCuidado, 'iniciaEn' | 'duracionMin' | 'creada'>): string {
  const minutos = Math.round((terminaEn(s).getTime() - s.creada.getTime()) / 60_000);
  if (minutos <= 0) return 'Se fue al final';
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  const cuanto = horas === 0 ? `${resto} min` : resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
  return `Se fue ${cuanto} antes del final`;
}
