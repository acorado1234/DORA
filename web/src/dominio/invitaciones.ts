/**
 * INVITACIONES (reglas): el código de "Te invitó Ana" (?de=xxxxxxxx). Nunca lleva el id de
 * nadie: 8 letras y números al azar. La base guarda de quién es y lo revisa al sumarse
 * (migración 20261101100000_invitaciones.sql).
 */

import { leerOrigen } from './origen';

export const LARGO_CODIGO = 8;
const LETRAS = 'abcdefghijkmnpqrstuvwxyz23456789';

/** 8 letras y números al azar, sin las que se confunden (l, o, 0, 1). */
export function crearCodigoInvitacion(azar: () => number = Math.random): string {
  return Array.from({ length: LARGO_CODIGO }, () => LETRAS[Math.floor(azar() * LETRAS.length)]).join('');
}

/** ¿Tiene la forma de un código? (La base dice si existe y si quien invitó sigue dentro.) "whatsapp" mide 8, pero es un origen.  */
export function codigoInvitacionValido(codigo: unknown): codigo is string {
  return typeof codigo === 'string' && /^[a-z0-9]{8}$/.test(codigo) && !leerOrigen(codigo);
}

/** "Te invitó Ana M. · ya está dentro" */
export function textoTeInvito(nombreConInicial: string): string {
  return `Te invitó ${nombreConInicial} · ya está dentro`;
}

/** El enlace a unas ganas con el código de quien lo comparte. */
export function enlaceConInvitacion(url: string, codigo: string | null): string {
  if (!codigo) return url;
  return `${url}${url.includes('?') ? '&' : '?'}de=${codigo}`;
}
