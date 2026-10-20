/**
 * CONTACTO EXPUESTO (reglas): "Aquí nadie ve tu número".
 * Detecta números de teléfono y enlaces a grupos de chat (WhatsApp, Telegram, Discord)
 * en lo que se publica. Es una regla de seguridad: en un grupo de chat, desconocidos
 * ven tu número. Instagram y los enlaces a contenido (YouTube, artículos) sí se permiten.
 *
 * El mensaje nunca es un "no" pelado: ofrece el camino de DORA (decisión del 20 oct 2026).
 */

export type ContactoExpuesto = 'telefono' | 'grupo';

// 8 dígitos seguidos o en 4-4 (los números de Guatemala), con o sin +502;
// o cualquier número internacional que empiece con + y tenga de 8 a 15 dígitos.
const TELEFONO_GT = /(?<!\d)(?:\+?502[\s.-]?)?[2-7]\d{3}[\s.-]?\d{4}(?!\d)/g;
const TELEFONO_INTERNACIONAL = /\+\d(?:[\s.-]?\d){7,14}/;
// "2026-2027" o "2024 2025" son años, no un teléfono.
const DOS_ANIOS = /^(?:19|20)\d\d[\s.-]?(?:19|20)\d\d$/;

// wa.me y api.whatsapp.com abren un chat directo con tu número.
const CHAT_DIRECTO = /\b(?:wa\.me|api\.whatsapp\.com)\b/i;
const GRUPOS = /\b(?:chat\.whatsapp\.com|whatsapp\.com\/(?:channel|invite)|t\.me|telegram\.(?:me|dog)|discord\.gg|discord\.com\/invite)\b/i;

// Los enlaces escritos dentro del texto (sus códigos traen números que no son teléfonos).
const ENLACES_EN_TEXTO = /(?:https?:\/\/|www\.)\S+|\b[\w-]+\.[a-z]{2,}\/\S*/gi;

function tieneTelefono(texto: string): boolean {
  const sinEnlaces = texto.replace(ENLACES_EN_TEXTO, ' ');
  if (TELEFONO_INTERNACIONAL.test(sinEnlaces)) return true;
  return [...sinEnlaces.matchAll(TELEFONO_GT)].some(([coincidencia]) => !DOS_ANIOS.test(coincidencia));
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

/** El mensaje amable si el texto expone contacto; si no, null. */
export function avisoEnTexto(texto: string): string | null {
  const encontrado = buscarContactoExpuesto(texto);
  return encontrado ? MENSAJE_CONTACTO[encontrado] : null;
}

/** El mensaje amable si el enlace manda a un chat o a un grupo; si no, null. */
export function avisoEnEnlace(enlace: string): string | null {
  const encontrado = buscarChatEnEnlace(enlace);
  return encontrado ? MENSAJE_CONTACTO[encontrado] : null;
}
