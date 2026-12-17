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

/**
 * Adonde vuelve alguien después de entrar (ej. las ganas o la comunidad que abrió por un enlace).
 * Solo se acepta "Para vos" (/), la página de unas ganas o de una comunidad, con o sin el código de quien invitó
 * (las ganas, también con "sumarme=1": vuelve a confirmar el "Yo también" que tocó sin cuenta), y el formulario de unas ganas nuevas, con o sin la idea de la que parte ("Tengo ganas de algo así", "Armarlas").
 * Cualquier otra cosa (otro sitio, "//", rutas raras) se ignora y la persona va a /inicio.
 */
const DESTINO_PERMITIDO = /^\/(eventos\/[0-9a-f-]{36}(\?(de=[a-z0-9]{8}&)?sumarme=1)?|(eventos\/[0-9a-f-]{36}|comunidades\/[a-z0-9-]{1,80})(\?de=[a-z0-9]{8})?)$/;
export const GANAS_NUEVAS = '/ganas/nueva';
const GANAS_DESDE_IDEA = /^\/ganas\/nueva\?idea=([a-z0-9-]{1,60})$/;

export function destinoSeguro(ruta: unknown): string | null {
  if (ruta === '/') return ruta;
  return typeof ruta === 'string' && (esGanasNuevas(ruta) || DESTINO_PERMITIDO.test(ruta)) ? ruta : null;
}

/** ¿Va al formulario de unas ganas nuevas, vacío o desde una idea? */
export function esGanasNuevas(destino: string): boolean {
  return destino === GANAS_NUEVAS || GANAS_DESDE_IDEA.test(destino);
}

/**
 * "Yo también" sin cuenta: adónde vuelve después de entrar (y de llenar el perfil si es nueva).
 * Lleva "sumarme=1" para que las ganas le pregunten "¿Te sumás?" sin tener que buscar el botón otra vez.
 */
export function destinoParaSumarme(eventoId: string, codigoInvitacion: string | null): string {
  return `/eventos/${eventoId}?${codigoInvitacion ? `de=${codigoInvitacion}&` : ''}sumarme=1`;
}

/**
 * ¿Sale la tarjeta "Te estás sumando a…"? Solo si volvió de entrar con "sumarme=1" y todavía se puede sumar
 * (no va ya, las ganas están publicadas y aceptan gente). Nunca la suma sola: la persona confirma con un toque.
 */
export function tocaConfirmarSumarme(sumarme: unknown, puedeApuntarse: boolean): boolean {
  return sumarme === '1' && puedeApuntarse;
}

/**
 * ¿Es la página de una comunidad (/comunidades/<slug>, sin nada más)? Esa sí se abre sin cuenta:
 * muestra la vista previa para compartir. "nueva", "editar" y lo demás siguen pidiendo entrar.
 */
const PAGINA_DE_COMUNIDAD = /^\/comunidades\/[a-z0-9]+(-[a-z0-9]+)*$/;

export function esVistaPreviaDeComunidad(ruta: string): boolean {
  return PAGINA_DE_COMUNIDAD.test(ruta) && ruta !== '/comunidades/nueva';
}

/**
 * Quien llega a /entrar?para=nuevas quiere armar sus ganas: ese destino se guarda cuando toca una forma de entrar.
 * Antes lo guardaba el proxy al redirigir, y bastaba con que el navegador precargara el botón "Tengo ganas de…".
 * Si venía de una idea (&idea=<id>), vuelve con ella; una idea mal escrita se ignora.
 */
export function destinoAlEntrar(para: unknown, idea?: unknown): string | null {
  if (para !== 'nuevas') return null;
  const conIdea = typeof idea === 'string' ? destinoSeguro(`${GANAS_NUEVAS}?idea=${idea}`) : null;
  return conIdea ?? GANAS_NUEVAS;
}

/** La cookie que guarda adonde volver. Dura una hora. */
export const COOKIE_DESTINO = 'dora_volver';

/** Las de volver y las de origen (dominio/origen.ts): solo las lee el servidor y duran una hora. */
export function opcionesCookieDeUnaHora(produccion: boolean) {
  return { httpOnly: true, sameSite: 'lax' as const, path: '/', maxAge: 3600, secure: produccion };
}

/** La pantalla de entrar, con el aviso de adónde vuelve la persona. */
export function entrarPara(destino: string): string {
  if (destino === '/') return '/entrar?para=feed';
  if (destino.startsWith('/comunidades/')) return '/entrar?para=comunidad';
  if (esGanasNuevas(destino)) {
    const idea = destino.match(GANAS_DESDE_IDEA)?.[1];
    return `/entrar?para=nuevas${idea ? `&idea=${idea}` : ''}`;
  }
  return '/entrar?para=ganas';
}
