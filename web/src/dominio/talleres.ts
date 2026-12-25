/**
 * GANAS DEL TALLER (reglas): el enlace /taller/CODIGO que Adrián comparte en un taller con colegios.
 * Lleva a unas ganas aprobadas y anota que la persona llegó por ese taller; el colegio nunca ve quién fue.
 * El código es de 6 a 8 letras o números; la base lo guarda en mayúsculas (migración 20261231030000).
 * Mientras la persona crea su cuenta, la cookie de origen (dominio/origen.ts) guarda "taller:CODIGO".
 */

const CODIGO_DE_TALLER = /^[A-Za-z0-9]{6,8}$/;

/** Si un código tiene la forma de un código de taller (sin espacios alrededor, mayúsculas o minúsculas). */
export function codigoDeTallerValido(valor: unknown): valor is string {
  return typeof valor === 'string' && CODIGO_DE_TALLER.test(valor.trim());
}

/** "Te invitó el taller de …": si el nombre ya empieza con "Taller", no lo repite. */
export function textoTeInvito(nombre: string): string {
  const limpio = nombre.trim();
  if (/^taller\b/i.test(limpio)) return `Te invitó el t${limpio.slice(1)}`;
  return `Te invitó el taller de ${limpio}`;
}

const RUTA_DE_TALLER = /^\/taller\/([A-Za-z0-9]{6,8})$/;
const PREFIJO_EN_COOKIE = 'taller:';

/** El código en mayúsculas si la ruta es /taller/CODIGO; si no, null. */
export function codigoDeLaRuta(ruta: string): string | null {
  return RUTA_DE_TALLER.exec(ruta)?.[1].toUpperCase() ?? null;
}

/** Lo que guarda la cookie de origen para un taller: "taller:CODIGO". */
export function valorDeTallerEnCookie(codigo: string): string {
  return PREFIJO_EN_COOKIE + codigo.trim().toUpperCase();
}

/** El código guardado en la cookie de origen, si es de un taller; cualquier otra cosa, null. */
export function codigoDeTallerEnCookie(valor: unknown): string | null {
  if (typeof valor !== 'string' || !valor.startsWith(PREFIJO_EN_COOKIE)) return null;
  const codigo = valor.slice(PREFIJO_EN_COOKIE.length);
  return codigoDeTallerValido(codigo) && codigo === codigo.trim() ? codigo.toUpperCase() : null;
}
