/**
 * ACCESO (reglas puras): cómo se limpian y validan el correo y el código para entrar.
 * Sin Supabase ni Next: se prueban solas en dominio.test.ts.
 */

/**
 * ¿El correo de Supabase ya trae el código de 6 números?
 * Todavía no: para editar la plantilla, Supabase pide un servicio de correo propio (SMTP, ej. Resend + dominio).
 * Mientras sea false, el correo solo trae el enlace y la pantalla no pide código.
 * Cuando esté pegada supabase/plantillas/entrar.html, se cambia a true en un PR y listo.
 */
export const CORREO_TRAE_CODIGO = false;

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Supabase manda códigos de 6 dígitos por defecto; se acepta hasta 8 por si se cambia ese ajuste. */
const CODIGO_VALIDO = /^\d{6,8}$/;

export function limpiarCorreo(texto: unknown): string {
  return String(texto ?? '').trim().toLowerCase();
}

export function esCorreoValido(correo: string): boolean {
  return CORREO_VALIDO.test(correo);
}

/** Quita espacios y guiones que la gente mete al copiar ("123 456" → "123456"). */
export function limpiarCodigo(texto: unknown): string {
  return String(texto ?? '').replace(/[\s-]/g, '');
}

export function esCodigoValido(codigo: string): boolean {
  return CODIGO_VALIDO.test(codigo);
}
