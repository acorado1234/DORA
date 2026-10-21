/**
 * PUBLICACIONES (reglas): qué es una publicación válida en el muro de una comunidad,
 * cuándo se abre el muro y cómo se dice "hace cuánto" se publicó.
 * Funciones puras: se prueban solas en dominio.test.ts.
 */
import { nacio, type ComunidadParaReglas } from './comunidades';
import { avisoEnEnlace, avisoEnTexto, ocultarNumeros } from './contacto';

export const TEXTO_PUBLICACION_MAX = 1000;
export const ENLACE_MAX = 500;

export type DatosPublicacion = { texto: string; enlace: string };
export type ErroresPublicacion = Partial<Record<keyof DatosPublicacion, string>>;

/** El muro se abre cuando la comunidad nace: antes solo se invita. */
export function muroAbierto(c: ComunidadParaReglas): boolean {
  return nacio(c);
}

export function limpiarTexto(texto: string): string {
  return texto.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Acepta "dora.gt/algo" y lo vuelve "https://dora.gt/algo". Vacío = sin enlace. */
export function limpiarEnlace(enlace: string): string | null {
  const e = enlace.trim();
  if (!e) return null;
  return /^https?:\/\//i.test(e) ? e.replace(/^http:\/\//i, 'https://') : `https://${e}`;
}

/** Lo que de verdad se publica: el texto limpio y con los números ocultos. */
export function prepararPublicacion(d: DatosPublicacion): DatosPublicacion {
  return { ...d, texto: ocultarNumeros(limpiarTexto(d.texto)) };
}

function esEnlaceValido(enlace: string): boolean {
  try {
    const url = new URL(enlace);
    return url.protocol === 'https:' && url.hostname.includes('.') && enlace.length <= ENLACE_MAX;
  } catch {
    return false;
  }
}

export function validarPublicacion(d: DatosPublicacion): ErroresPublicacion {
  const errores: ErroresPublicacion = {};
  const texto = limpiarTexto(d.texto);
  if (!texto) errores.texto = 'Escribí algo para la comunidad.';
  else if (texto.length > TEXTO_PUBLICACION_MAX) errores.texto = `Máximo ${TEXTO_PUBLICACION_MAX} caracteres.`;
  else {
    const aviso = avisoEnTexto(texto);
    if (aviso) errores.texto = aviso;
  }
  const enlace = limpiarEnlace(d.enlace);
  if (enlace && !esEnlaceValido(enlace)) errores.enlace = 'Ese enlace no se ve bien. Probá copiarlo otra vez.';
  else if (enlace) {
    const aviso = avisoEnEnlace(enlace);
    if (aviso) errores.enlace = aviso;
  }
  return errores;
}

/** El dominio de un enlace, para mostrarlo corto: "youtube.com". */
export function dominioDe(enlace: string): string {
  try {
    return new URL(enlace).hostname.replace(/^www\./, '');
  } catch {
    return enlace;
  }
}

const MINUTO = 60_000;
const HORA = 60 * MINUTO;

/** "ahora", "hace 5 min", "hace 3 h", "ayer" o la fecha corta ("3 oct"). */
export function haceCuanto(fecha: Date, ahora: Date = new Date()): string {
  const pasado = ahora.getTime() - fecha.getTime();
  if (pasado < MINUTO) return 'ahora';
  if (pasado < HORA) return `hace ${Math.floor(pasado / MINUTO)} min`;
  if (pasado < 24 * HORA) return `hace ${Math.floor(pasado / HORA)} h`;
  if (pasado < 48 * HORA) return 'ayer';
  return new Intl.DateTimeFormat('es-GT', { day: 'numeric', month: 'short', timeZone: 'America/Guatemala' })
    .format(fecha)
    .replace('.', '');
}
