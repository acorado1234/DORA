/**
 * COMUNIDADES (reglas): cuándo una comunidad "nace" y cuánto le falta.
 * Funciones puras: no saben de pantallas ni de base de datos, por eso se prueban solas.
 * La misma regla vive en la base (vista comunidades_resumen) para que nadie la salte.
 */
import { NACE } from './catalogos';

export type TipoComunidad = 'institucion' | 'abierta';

export type ComunidadParaReglas = {
  tipo: TipoComunidad;
  miembros: number;
};

/** Las instituciones existen desde el inicio; las abiertas nacen al llegar a NACE miembros. */
export function nacio(c: ComunidadParaReglas): boolean {
  return c.tipo === 'institucion' || c.miembros >= NACE;
}

/** Cuántas personas le faltan para nacer (0 si ya nació). */
export function faltanParaNacer(c: ComunidadParaReglas): number {
  return nacio(c) ? 0 : NACE - c.miembros;
}

/** True justo cuando la persona que se une es la que la hace nacer. */
export function nacioConEsteMiembro(c: ComunidadParaReglas): boolean {
  return c.tipo === 'abierta' && c.miembros + 1 === NACE;
}
