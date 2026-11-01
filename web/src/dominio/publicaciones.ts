/**
 * PUBLICACIONES (reglas): qué es una publicación válida en el muro de una comunidad,
 * cuándo se abre el muro, cómo se dice "hace cuánto" se publicó y por qué se reporta.
 * Funciones puras: se prueban solas en dominio.test.ts.
 */
import { nacio, type ComunidadParaReglas } from './comunidades';
import { avisoEnEnlace, avisoEnTexto, ocultarNumeros } from './contacto';
import { esEnlaceValido, limpiarEnlace } from './enlaces';

export const TEXTO_PUBLICACION_MAX = 1000;

export type DatosPublicacion = { texto: string; enlace: string };
export type ErroresPublicacion = Partial<Record<keyof DatosPublicacion, string>>;

/** El muro se abre cuando la comunidad nace: antes solo se invita. */
export function muroAbierto(c: ComunidadParaReglas): boolean {
  return nacio(c);
}

export function limpiarTexto(texto: string): string {
  return texto.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Lo que de verdad se publica: el texto limpio y con los números ocultos. */
export function prepararPublicacion(d: DatosPublicacion): DatosPublicacion {
  return { ...d, texto: ocultarNumeros(limpiarTexto(d.texto)) };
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

// ===== Reportar (migración 20261101170000_reportar_publicaciones.sql) =====

export const MOTIVOS_REPORTE = [
  { id: 'venta', texto: 'Venta o publicidad' },
  { id: 'spam', texto: 'Spam o se repite' },
  { id: 'ofensiva', texto: 'Ofensiva o acoso' },
  { id: 'riesgo', texto: 'Pone en riesgo a alguien' },
  { id: 'otro', texto: 'Otra cosa' },
] as const;

/** El texto del motivo que se guarda, o null si no es uno de la lista. */
export function motivoDeReporte(id: unknown): string | null {
  return MOTIVOS_REPORTE.find((m) => m.id === id)?.texto ?? null;
}

/**
 * Si la base frenó por el tope por hora (10 publicaciones o 20 reportes), su mensaje para mostrarlo tal cual;
 * si fue otra cosa, null (migración 20261101190000_tope_por_hora.sql).
 */
export function mensajeDeTopePorHora(error: unknown): string | null {
  const texto = error instanceof Error ? error.message : '';
  const encontrado = texto.match(/(Llegaste a \d+ publicaciones en una hora\.[^]*|Ya mandaste muchos reportes en una hora\.[^]*)$/);
  return encontrado ? encontrado[1].trim() : null;
}
