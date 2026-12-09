/**
 * HAY MESA (reglas): los huecos que un lugar aprobado le guarda a DORA (una mesa, un día, una hora).
 * Adrián los carga desde /admin/lugares y después aparecen en "Ideas para esta semana".
 * Un hueco solo vale en un lugar del catálogo (regla de fuego 2), en el futuro y con cupo para
 * el mínimo entre desconocidos (regla de fuego 1). La base (migración de s36-1) vuelve a revisar todo.
 */

import { aFechaGuatemala, DURACIONES, FECHA_GT, HORA_GT, type DatosEvento } from './eventos';
import type { EstadoLugar } from './lugares';
import { MINIMO_DESCONOCIDOS } from './minimos';

export const CUPO_HUECO_MAX = 20;
export const NOTA_HUECO_MAX = 80;
export const NOTA_HUECO_DE_SIEMPRE = 'Mesa a nombre de DORA';

export type HuecoParaRevisar = {
  estadoLugar: EstadoLugar;
  iniciaEn: Date;
  cupo: number;
  nota: string;
};

/** Qué le falta al hueco, en una frase para el formulario; null si está bien. */
export function problemaDelHueco(h: HuecoParaRevisar, ahora: Date = new Date()): string | null {
  if (h.estadoLugar !== 'aprobado') return 'Elegí un lugar que ya esté en el catálogo.';
  if (Number.isNaN(h.iniciaEn.getTime()) || h.iniciaEn.getTime() <= ahora.getTime()) {
    return 'Elegí un día y una hora que todavía no hayan pasado.';
  }
  if (!Number.isInteger(h.cupo) || h.cupo < MINIMO_DESCONOCIDOS || h.cupo > CUPO_HUECO_MAX) {
    return `El cupo va de ${MINIMO_DESCONOCIDOS} a ${CUPO_HUECO_MAX} personas.`;
  }
  if (h.nota.trim().length > NOTA_HUECO_MAX) return `La nota cabe en ${NOTA_HUECO_MAX} letras.`;
  return null;
}

export function huecoValido(h: HuecoParaRevisar, ahora: Date = new Date()): boolean {
  return problemaDelHueco(h, ahora) === null;
}

/** La nota que se muestra: la que escribió Adrián o la de siempre si la dejó vacía. */
export function notaDelHueco(nota: string | null | undefined): string {
  const limpia = (nota ?? '').trim();
  return limpia || NOTA_HUECO_DE_SIEMPRE;
}

/** Lo que llega del formulario de /admin/lugares, tal cual (texto). */
export type DatosHueco = { lugarId: string; fecha: string; hora: string; cupo: string; nota: string };

export function leerHuecoDelFormulario(formulario: FormData): DatosHueco {
  const texto = (campo: string) => String(formulario.get(campo) ?? '');
  return { lugarId: texto('lugarId'), fecha: texto('fecha'), hora: texto('hora'), cupo: texto('cupo'), nota: texto('nota') };
}

/** El formulario vuelto hueco para revisar: día y hora de Guatemala; una fecha rota queda como fecha inválida. */
export function huecoDelFormulario(d: DatosHueco, estadoLugar: EstadoLugar): HuecoParaRevisar {
  return {
    estadoLugar,
    iniciaEn: aFechaGuatemala(d.fecha, d.hora) ?? new Date(Number.NaN),
    cupo: Number(d.cupo),
    nota: d.nota.replace(/\s+/g, ' ').trim(),
  };
}

/**
 * En "Ideas para esta semana" (s36-2): un hueco libre invita a armarlo ("Lo armo"); uno ya tomado por
 * unas ganas vivas lleva a sumarse a esas ganas, para que no haya dos iguales. Si las ganas que lo
 * tomaron se cancelaron, el hueco vuelve a estar libre (igual que en tomar_hueco de la base).
 */
export type HuecoEnIdeas = { eventoId: string | null; eventoCancelado: boolean };
export type QueHacerConElHueco = { tipo: 'armar' } | { tipo: 'sumarse'; eventoId: string };

export function queHacerConElHueco(h: HuecoEnIdeas): QueHacerConElHueco {
  if (h.eventoId && !h.eventoCancelado) return { tipo: 'sumarse', eventoId: h.eventoId };
  return { tipo: 'armar' };
}

/** Cuántas mesas salen arriba de las ideas: pocas, para que se sientan especiales. */
export const MESAS_EN_IDEAS = 3;

/** Las mesas de la semana para una persona: las de su zona primero, después las demás, hasta MESAS_EN_IDEAS. */
export function mesasParaIdeas<T extends { zona: string | null; iniciaEn: Date }>(huecos: T[], zona: string | null): T[] {
  const deMiZona = (h: T) => (zona !== null && h.zona === zona ? 0 : 1);
  return [...huecos].sort((a, b) => deMiZona(a) - deMiZona(b) || a.iniciaEn.getTime() - b.iniciaEn.getTime()).slice(0, MESAS_EN_IDEAS);
}

/**
 * "Lo armo": "Tengo ganas de…" arranca con el lugar, día, hora y duración de la mesa, en persona y con
 * el cupo de la mesa como máximo. El qué lo escribe la persona; todo pasa por las reglas de siempre.
 */
export function llenarDesdeHueco(h: { lugarId: string; iniciaEn: Date; duracionMin: number; cupo: number }): Partial<DatosEvento> {
  const duracion = DURACIONES.some((d) => d.minutos === h.duracionMin) ? h.duracionMin : DURACIONES[0].minutos;
  return {
    modalidad: 'presencial',
    lugarId: h.lugarId,
    fecha: FECHA_GT.format(h.iniciaEn),
    hora: HORA_GT.format(h.iniciaEn),
    duracionMin: String(duracion),
    maximo: String(h.cupo),
  };
}
