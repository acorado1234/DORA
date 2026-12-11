/**
 * COMPARTIR (reglas): un solo botón "Compartir" que abre la hoja del teléfono (WhatsApp, Instagram,
 * Mensajes…) y, si el teléfono no la tiene, WhatsApp con el mensaje listo. Lo usan las ganas,
 * las comunidades y "Para vos". DORA no ve a quién se manda ni guarda nada.
 */
import { enlaceWhatsApp } from './enlaces';

export type DatosParaCompartir = { title: string; text: string; url?: string };
export type FormaDeCompartir = 'nativo' | 'whatsapp';

const ULTIMO_ENLACE = /\s*(https?:\/\/\S+)\s*$/;

/**
 * Lo que recibe la hoja del teléfono: título "DORA" (sin lema), el texto de siempre y el enlace aparte,
 * para que la app que elija la persona no lo repita. Si el texto no termina en enlace, va entero.
 */
export function datosParaCompartir(texto: string): DatosParaCompartir {
  const enlace = texto.match(ULTIMO_ENLACE);
  if (!enlace) return { title: 'DORA', text: texto.trim() };
  const sinEnlace = texto.slice(0, enlace.index).replace(/:$/, '').trim();
  return { title: 'DORA', text: sinEnlace, url: enlace[1] };
}

/** Con hoja del teléfono, se usa esa; si no, WhatsApp. */
export function formaDeCompartir(puedeNativo: boolean): FormaDeCompartir {
  return puedeNativo ? 'nativo' : 'whatsapp';
}

/** Si la persona cierra la hoja ("AbortError") no pasa nada; cualquier otro error cae a WhatsApp. */
export function debeIrAWhatsApp(nombreDelError: string): boolean {
  return nombreDelError !== 'AbortError';
}

/** El respaldo: el mismo texto, entero, en WhatsApp. */
export function enlaceDeRespaldo(texto: string): string {
  return enlaceWhatsApp(texto);
}
