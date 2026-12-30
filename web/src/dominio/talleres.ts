/**
 * GANAS DEL TALLER (reglas): el enlace /taller/CODIGO que Adrián comparte en un taller con colegios.
 * Lleva a unas ganas aprobadas y anota que la persona llegó por ese taller; el colegio nunca ve quién fue.
 * El código es de 6 a 8 letras o números; la base lo guarda en mayúsculas (migración 20261231030000).
 * Mientras la persona crea su cuenta, la cookie de origen (dominio/origen.ts) guarda "taller:CODIGO".
 * Un admin los crea en /admin/talleres: nombre de 3 a 60, código sugerido sin letras que se confundan.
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

export const NOMBRE_DE_TALLER_MIN = 3;
export const NOMBRE_DE_TALLER_MAX = 60;

/** Sin 0, O, 1, I ni L: un código que se dicta en voz alta en el taller no se confunde. */
const LETRAS_DEL_CODIGO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Un código de 6 para sugerir en el formulario; `azar` devuelve de 0 a 1 (se cambia en las pruebas). */
export function sugerirCodigoDeTaller(azar: () => number = Math.random): string {
  let codigo = '';
  for (let i = 0; i < 6; i++) codigo += LETRAS_DEL_CODIGO[Math.floor(azar() * LETRAS_DEL_CODIGO.length) % LETRAS_DEL_CODIGO.length];
  return codigo;
}

export type DatosTaller = { nombre: string; codigo: string; eventoId: string };
export type ErroresTaller = Partial<Record<keyof DatosTaller, string>>;

/** Lo que se escribió, sin espacios alrededor y el código en mayúsculas, como lo guarda la base. */
export function prepararTaller(d: DatosTaller): DatosTaller {
  return { nombre: d.nombre.trim().replace(/\s+/g, ' '), codigo: d.codigo.trim().toUpperCase(), eventoId: d.eventoId.trim() };
}

/** Qué falta para crear el taller (ya preparado); vacío si está bien. */
export function validarTaller(d: DatosTaller): ErroresTaller {
  const errores: ErroresTaller = {};
  if (d.nombre.length < NOMBRE_DE_TALLER_MIN || d.nombre.length > NOMBRE_DE_TALLER_MAX) {
    errores.nombre = `Un nombre de ${NOMBRE_DE_TALLER_MIN} a ${NOMBRE_DE_TALLER_MAX} letras, ej. «IA · Colegio X».`;
  }
  if (!codigoDeTallerValido(d.codigo)) errores.codigo = 'De 6 a 8 letras o números, sin espacios ni signos.';
  if (!d.eventoId) errores.eventoId = 'Elegí las ganas a las que lleva el enlace.';
  return errores;
}

/** La ruta pública del taller, la que se comparte. */
export function rutaDeTaller(codigo: string): string {
  return `/taller/${codigo.trim().toUpperCase()}`;
}

/** La pantalla que se proyecta en el salón: QR, contador y "Faltan N". */
export function rutaDePantallaDelTaller(codigo: string): string {
  return `${rutaDeTaller(codigo)}/pantalla`;
}

/** La hoja para imprimir y pegar en el salón: QR, enlace y 3 pasos. */
export function rutaDeHojaDelTaller(codigo: string): string {
  return `${rutaDeTaller(codigo)}/hoja`;
}

/** Los 3 pasos de la hoja del taller: cortos, en voseo y sin prometer nada que las reglas de fuego no permitan. */
export const PASOS_DE_LA_HOJA = [
  'Escaneá el QR con la cámara del teléfono.',
  'Tocá «Yo también» en las ganas del taller.',
  'Si se arma con 5, nos vemos en un lugar público.',
] as const;

export const MENSAJE_PARA_EL_COLEGIO_MAX = 400;

/**
 * El mensaje que el admin copia para la persona adulta que coordina en el colegio (docente o coordinación):
 * qué es la pantalla y qué es la hoja, con sus dos enlaces. Sin nombres de estudiantes ni datos de menores.
 * `sitio` es la dirección pública sin barra final, ej. "https://dora.gt".
 */
export function textoParaElColegio(taller: { nombre: string; codigo: string }, sitio: string): string {
  return [
    `Hola. Para el taller «${taller.nombre.trim()}» hay dos enlaces de DORA:`,
    `· Pantalla: proyectala en clase. ${sitio}${rutaDePantallaDelTaller(taller.codigo)}`,
    `· Hoja: imprimila y pegala en el salón. ${sitio}${rutaDeHojaDelTaller(taller.codigo)}`,
    'Basta con escanear el QR. Nadie se junta a solas: si se arma, es con 5 o más y en un lugar público.',
  ].join('\n');
}
