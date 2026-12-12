/**
 * INSTALABLE (reglas): cuándo invitar a poner DORA en la pantalla de inicio y de qué forma.
 * Nunca a quien ya la abre instalada (ícono o app de la tienda) ni a quien todavía no hizo nada (sin "Yo también" ni comunidad),
 * y nunca otra vez antes de 14 días si dijo "Ahora no". Sin React ni navegador: lo que pasa aquí se prueba.
 */

export const DIAS_SIN_INVITAR_A_INSTALAR = 14;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

export type DatosParaInvitarAInstalar = {
  /** Ya la abre desde el ícono (pantalla completa). */
  instalada: boolean;
  /** Cuándo tocó "Ahora no" por última vez (null = nunca). */
  ultimaVezOculta: Date | null;
  ahora: Date;
  /** Tiene al menos un "Yo también" o una comunidad: ya hay algo a qué volver. */
  yaHizoAlgo: boolean;
};

export function tocaInvitarAInstalar({ instalada, ultimaVezOculta, ahora, yaHizoAlgo }: DatosParaInvitarAInstalar): boolean {
  if (instalada || !yaHizoAlgo) return false;
  if (!ultimaVezOculta) return true;
  return ahora.getTime() - ultimaVezOculta.getTime() >= DIAS_SIN_INVITAR_A_INSTALAR * MS_POR_DIA;
}

/** Lo que deja Capacitor en window cuando DORA corre dentro de la app de Android. */
type PuenteNativo = { isNativePlatform?: () => boolean };

/** DORA abierta desde la app de la tienda (Capacitor): ahí ya está instalada, no se ofrece instalar. */
export function esAppNativa(puente: unknown): boolean {
  const nativo = (puente ?? {}) as PuenteNativo;
  return typeof nativo.isNativePlatform === 'function' && nativo.isNativePlatform() === true;
}

/**
 * "boton": el navegador ofrece instalar (Android/Chrome).
 * "pasos-iphone": Safari en iPhone o iPad; se instala a mano con 3 pasos.
 * "abrir-en-safari": iPhone en otro navegador (Chrome, Instagram…), donde no se puede.
 * null: no hay forma conocida de instalar en este navegador; no se invita.
 */
export type FormaDeInstalar = 'boton' | 'pasos-iphone' | 'abrir-en-safari';

const ES_IPHONE = /iPhone|iPad|iPod/i;
const OTRO_NAVEGADOR_EN_IPHONE = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|Instagram|FBAN|FBAV|TikTok|musical_ly|Line\//i;

/** iPhone, iPad o iPod: ahí solo hay avisos si DORA está instalada. */
export function esIphone(navegador: string): boolean {
  return ES_IPHONE.test(navegador);
}

export function formaDeInstalar(navegador: string, ofreceInstalar: boolean): FormaDeInstalar | null {
  if (ofreceInstalar) return 'boton';
  if (!esIphone(navegador)) return null;
  return OTRO_NAVEGADOR_EN_IPHONE.test(navegador) ? 'abrir-en-safari' : 'pasos-iphone';
}

/** Lee la fecha guardada del "Ahora no"; cualquier cosa rara cuenta como "nunca". */
export function leerFechaOculta(guardado: string | null): Date | null {
  if (!guardado) return null;
  const fecha = new Date(guardado);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}
