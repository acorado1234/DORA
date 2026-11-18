/**
 * REDES DE UNA COMUNIDAD (reglas): Instagram, TikTok y web que pone quien la creó.
 * Acepta "@ana.gt", "instagram.com/ana.gt" o "https://ana.gt"; nunca un número ni
 * WhatsApp, Telegram o Discord (aquí nadie ve tu número). La base revisa lo mismo.
 */

export type Red = 'instagram' | 'tiktok' | 'web';
export type RedesDeComunidad = Record<Red, string | null>;
export type ErroresRedes = Partial<Record<Red, string>>;

const USUARIO: Record<Exclude<Red, 'web'>, RegExp> = {
  instagram: /^[A-Za-z0-9._]{1,30}$/,
  tiktok: /^[A-Za-z0-9._]{2,24}$/,
};
const DOMINIO_DE: Record<Exclude<Red, 'web'>, RegExp> = {
  instagram: /^(https?:\/\/)?(www\.)?instagram\.com\//i,
  tiktok: /^(https?:\/\/)?(www\.)?tiktok\.com\/@?/i,
};
const CHAT_PRIVADO = /(wa\.me|whatsapp|t\.me|telegram|discord)/i;
const PARECE_TELEFONO = /^\+?[\d\s().-]{7,}$/;
export const WEB_MAX = 200;

export const AVISO_CHAT_PRIVADO = 'Ese enlace no va aquí: en DORA nadie ve tu número. El Instagram sí.';

export type RedLimpia = { valor: string | null } | { error: string };

/** Deja una red lista para guardar, o dice por qué no va. Vacío = sin esa red. */
export function limpiarRed(red: Red, texto: string): RedLimpia {
  const t = texto.trim();
  if (!t) return { valor: null };
  if (CHAT_PRIVADO.test(t) || PARECE_TELEFONO.test(t)) return { error: AVISO_CHAT_PRIVADO };
  return red === 'web' ? limpiarWeb(t) : limpiarUsuario(red, t);
}

function limpiarUsuario(red: Exclude<Red, 'web'>, texto: string): RedLimpia {
  const usuario = texto.replace(DOMINIO_DE[red], '').replace(/^@/, '').replace(/[/?#].*$/, '');
  if (USUARIO[red].test(usuario)) return { valor: usuario };
  return { error: red === 'instagram' ? 'Escribí solo el usuario, como @tucomunidad.' : 'Escribí solo el usuario de TikTok, como @tucomunidad.' };
}

function limpiarWeb(texto: string): RedLimpia {
  const web = /^https?:\/\//i.test(texto) ? texto.replace(/^http:\/\//i, 'https://') : `https://${texto}`;
  try {
    const url = new URL(web);
    if (url.hostname.includes('.') && web.length <= WEB_MAX && !/\s/.test(web)) return { valor: web };
  } catch {
    // cae al aviso de abajo
  }
  return { error: 'Esa dirección no se ve bien. Probá con algo como tucomunidad.com.' };
}

/** Las tres redes de un formulario, limpias, o los avisos de cada campo que no va. */
export function limpiarRedes(entrada: Record<Red, string>): { redes: RedesDeComunidad } | { errores: ErroresRedes } {
  const redes: RedesDeComunidad = { instagram: null, tiktok: null, web: null };
  const errores: ErroresRedes = {};
  for (const red of ['instagram', 'tiktok', 'web'] as const) {
    const limpia = limpiarRed(red, entrada[red]);
    if ('error' in limpia) errores[red] = limpia.error;
    else redes[red] = limpia.valor;
  }
  return Object.keys(errores).length > 0 ? { errores } : { redes };
}

/** A dónde lleva cada red al tocarla. */
export function enlaceDeRed(red: Red, valor: string): string {
  if (red === 'instagram') return `https://www.instagram.com/${valor}`;
  if (red === 'tiktok') return `https://www.tiktok.com/@${valor}`;
  return valor;
}

/** Cómo se ve cada red en la comunidad: "@ana.gt" o "ana.gt". */
export function textoDeRed(red: Red, valor: string): string {
  return red === 'web' ? valor.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '') : `@${valor}`;
}
