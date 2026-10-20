/**
 * PERFILES (reglas): qué necesita una persona para entrar a DORA.
 * Regla de seguridad innegociable: solo mayores de 18. Los estudiantes de colegio
 * participan a través de su institución verificada, nunca con perfil propio.
 */
import { buscarArea, esRolValido } from './catalogos';

export const NOMBRE_MIN = 2;
export const NOMBRE_MAX = 40;
export const INTERESES_MAX = 5;

export type DatosPerfil = {
  nombre: string;
  rol: string;
  /** Ids de AREAS, de 1 a INTERESES_MAX, sin repetir. */
  intereses: string[];
  mayorDeEdad: boolean;
};

export type ErroresPerfil = Partial<Record<keyof DatosPerfil, string>>;

/** Quita repetidos y vacíos, respetando el orden en que se eligieron. */
export function limpiarIntereses(intereses: readonly string[]): string[] {
  return [...new Set(intereses.map((i) => i.trim()).filter(Boolean))];
}

/** Limpia espacios repetidos y bordes del nombre. */
export function limpiarNombre(nombre: string): string {
  return nombre.replace(/\s+/g, ' ').trim();
}

export function validarPerfil(d: DatosPerfil): ErroresPerfil {
  const errores: ErroresPerfil = {};
  const nombre = limpiarNombre(d.nombre);
  if (nombre.length < NOMBRE_MIN) errores.nombre = 'Escribí tu nombre.';
  else if (nombre.length > NOMBRE_MAX) errores.nombre = `Máximo ${NOMBRE_MAX} letras.`;
  if (!esRolValido(d.rol)) errores.rol = 'Elegí quién sos.';
  const intereses = limpiarIntereses(d.intereses);
  if (intereses.length === 0) errores.intereses = 'Elegí al menos una cosa que te mueva.';
  else if (intereses.length > INTERESES_MAX) errores.intereses = `Elegí hasta ${INTERESES_MAX}.`;
  else if (!intereses.every((i) => buscarArea(i))) errores.intereses = 'Hay un interés que no existe.';
  if (!d.mayorDeEdad) errores.mayorDeEdad = 'DORA es para mayores de 18. Los estudiantes participan con su institución.';
  return errores;
}

export function esPerfilValido(d: DatosPerfil): boolean {
  return Object.keys(validarPerfil(d)).length === 0;
}

/** Iniciales para el avatar: "Ana López" → "AL". */
export function iniciales(nombre: string): string {
  const partes = limpiarNombre(nombre).split(' ').filter(Boolean);
  if (partes.length === 0) return '?';
  const primera = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primera + ultima).toUpperCase();
}
