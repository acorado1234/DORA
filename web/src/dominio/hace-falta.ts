/**
 * YO LO LLEVO (reglas): unas ganas pueden decir qué hace falta (un balón, un tablero) y una sola persona
 * que va lo toma. Es opcional: ir nunca cuesta nada. La cosa va corta, sin números ni enlaces (así no se
 * cuela un teléfono ni un chat), con el mismo filtro de chats que la descripción. La base exige lo mismo
 * (migración 20261209090000_yo_lo_llevo.sql); esta regla da el mensaje amable antes de llegar allá.
 */
import { avisoEnTexto } from './contacto';

export const HACE_FALTA_MAX = 24;

const CON_NUMEROS = /\d/;
const CON_ENLACE = /[@/:]|www|\.(com|gt|net|org|me|ly|io)\b/i;

/** El mensaje si la cosa no se puede guardar; null si está bien o si está vacía (no hace falta nada). */
export function errorEnLoQueHaceFalta(texto: string): string | null {
  const cosa = texto.trim();
  if (!cosa) return null;
  if (cosa.length > HACE_FALTA_MAX) return `Máximo ${HACE_FALTA_MAX} letras.`;
  if (CON_NUMEROS.test(cosa)) return 'Sin números: solo qué hace falta, como "balón".';
  return avisoEnTexto(cosa) ?? (CON_ENLACE.test(cosa) ? 'Sin enlaces: solo qué hace falta, como "balón".' : null);
}

/** Lo que se guarda: la cosa sin espacios de más, o null si no hace falta nada. */
export function prepararLoQueHaceFalta(texto: string): string | null {
  return texto.trim().replace(/\s+/g, ' ') || null;
}
