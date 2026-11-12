/**
 * ENLACES (reglas): completar, revisar y mostrar corto un enlace que alguien pega.
 * Los usan el muro y los eventos.
 */

export const ENLACE_MAX = 500;

/** Acepta "dora.gt/algo" y lo vuelve "https://dora.gt/algo". Vacío = sin enlace. */
export function limpiarEnlace(enlace: string): string | null {
  const e = enlace.trim();
  if (!e) return null;
  return /^https?:\/\//i.test(e) ? e.replace(/^http:\/\//i, 'https://') : `https://${e}`;
}

export function esEnlaceValido(enlace: string): boolean {
  try {
    const url = new URL(enlace);
    return url.protocol === 'https:' && url.hostname.includes('.') && enlace.length <= ENLACE_MAX;
  } catch {
    return false;
  }
}

/** El dominio de un enlace, para mostrarlo corto: "youtube.com". */
export function dominioDe(enlace: string): string {
  try {
    return new URL(enlace).hostname.replace(/^www\./, '');
  } catch {
    return enlace;
  }
}

/** Abre WhatsApp con el mensaje listo: la persona elige a quién mandarlo. DORA no ve ni guarda el chat. */
export function enlaceWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
