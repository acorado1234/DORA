/**
 * CONTACTO EXPUESTO (reglas): "Aquí nadie ve tu número".
 * Detecta números de teléfono y enlaces a grupos de chat (WhatsApp, Telegram, Discord)
 * en lo que se publica. Es una regla de seguridad: en un grupo de chat, desconocidos
 * ven tu número. Instagram y los enlaces a contenido (YouTube, artículos) sí se permiten.
 *
 * El mensaje nunca es un "no" pelado: ofrece el camino de DORA (decisión del 20 oct 2026).
 * Los números no rebotan: mientras escribe, la persona ve un aviso suave y, al publicar,
 * el número sale como [número oculto] (decisión del 20 oct 2026). Los chats y grupos sí frenan.
 */

export type ContactoExpuesto = 'telefono' | 'grupo';

// 8 dígitos seguidos o en 4-4 (los números de Guatemala), con o sin +502;
// o cualquier número internacional que empiece con + y tenga de 8 a 15 dígitos.
const TELEFONO_GT = /(?<!\d)(?:\+?502[\s.-]?)?[2-7]\d{3}[\s.-]?\d{4}(?!\d)/g;
const TELEFONO_INTERNACIONAL = /\+\d(?:[\s.-]?\d){7,14}/g;
// "2026-2027" o "2024 2025" son años, no un teléfono.
const DOS_ANIOS = /^(?:19|20)\d\d[\s.-]?(?:19|20)\d\d$/;

// wa.me y api.whatsapp.com abren un chat directo con tu número.
const CHAT_DIRECTO = /\b(?:wa\.me|api\.whatsapp\.com)\b/i;
const GRUPOS = /\b(?:chat\.whatsapp\.com|whatsapp\.com\/(?:channel|invite)|t\.me|telegram\.(?:me|dog)|discord\.gg|discord\.com\/invite)\b/i;

// Los enlaces escritos dentro del texto (sus códigos traen números que no son teléfonos).
const ENLACES_EN_TEXTO = /(?:https?:\/\/|www\.)\S+|\b[\w-]+\.[a-z]{2,}\/\S*/gi;

export const NUMERO_OCULTO = '[número oculto]';
export const AVISO_NUMERO = 'Ese número no se va a ver: aquí nadie ve tu número.';

function ocultarEnTramo(tramo: string): string {
  return tramo
    .replace(TELEFONO_INTERNACIONAL, NUMERO_OCULTO)
    .replace(TELEFONO_GT, (coincidencia) => (DOS_ANIOS.test(coincidencia) ? coincidencia : NUMERO_OCULTO));
}

/** Cambia cada teléfono del texto por [número oculto]. Los enlaces quedan intactos. */
export function ocultarNumeros(texto: string): string {
  let resultado = '';
  let desde = 0;
  for (const enlace of texto.matchAll(ENLACES_EN_TEXTO)) {
    resultado += ocultarEnTramo(texto.slice(desde, enlace.index)) + enlace[0];
    desde = enlace.index + enlace[0].length;
  }
  return resultado + ocultarEnTramo(texto.slice(desde));
}

function tieneTelefono(texto: string): boolean {
  return ocultarNumeros(texto) !== texto;
}

/** ¿Este enlace manda a un chat o a un grupo? */
export function buscarChatEnEnlace(enlace: string): ContactoExpuesto | null {
  if (GRUPOS.test(enlace)) return 'grupo';
  if (CHAT_DIRECTO.test(enlace)) return 'telefono';
  return null;
}

/** ¿Este texto expone un número o manda a un chat o a un grupo? */
export function buscarContactoExpuesto(texto: string): ContactoExpuesto | null {
  return buscarChatEnEnlace(texto) ?? (tieneTelefono(texto) ? 'telefono' : null);
}

export const MENSAJE_CONTACTO: Record<ContactoExpuesto, string> = {
  telefono: 'Aquí nadie ve tu número: así nadie queda expuesto. Quitalo y seguí la plática aquí en DORA.',
  grupo: 'Aquí nadie ve tu número, y en un grupo de chat todos lo ven. Juntá a tu gente aquí: el muro es solo de ustedes.',
};

/** Lo que frena al publicar: un chat o un grupo escrito en el texto. Si no hay, null. */
export function avisoEnTexto(texto: string): string | null {
  const encontrado = buscarChatEnEnlace(texto);
  return encontrado ? MENSAJE_CONTACTO[encontrado] : null;
}

/** El aviso en vivo mientras escribe: el chat que frena o el número que se va a ocultar. */
export function avisoMientrasEscribe(texto: string): string | null {
  return avisoEnTexto(texto) ?? (tieneTelefono(texto) ? AVISO_NUMERO : null);
}

/** El mensaje amable si el enlace manda a un chat o a un grupo; si no, null. */
export function avisoEnEnlace(enlace: string): string | null {
  const encontrado = buscarChatEnEnlace(enlace);
  return encontrado ? MENSAJE_CONTACTO[encontrado] : null;
}
