/**
 * CASOS DE CONTACTO (solo para pruebas): una sola lista para la app y para la base.
 * La corren dominio.test.ts contra contacto.ts y supabase/pruebas/numeros-ocultos.test.ts
 * contra las funciones de la base. Si una regla cambia en un solo lado, la prueba falla.
 */
import type { ContactoExpuesto } from './contacto';

/** Lo que se escribe → lo que se guarda. */
export const CASOS_DE_NUMEROS: [string, string][] = [
  ['escribime al 5555-1234', 'escribime al [número oculto]'],
  ['whats 4123 4567', 'whats [número oculto]'],
  ['llamá 22334455', 'llamá [número oculto]'],
  ['+502 5555 1234', '[número oculto]'],
  ['50255551234', '[número oculto]'],
  ['5555\u00a01234 con un espacio que no se ve', '[número oculto] con un espacio que no se ve'],
  ['tel. +1 415 555 0134', 'tel. [número oculto]'],
  ['Info al 5555-1234 o al +502 4123 4567, ¡vengan!', 'Info al [número oculto] o al [número oculto], ¡vengan!'],
  ['mirá youtube.com/watch?v=a23456789b y llamá 22334455', 'mirá youtube.com/watch?v=a23456789b y llamá [número oculto]'],
  ['temporada 2026-2027 o al 5555-1234', 'temporada 2026-2027 o al [número oculto]'],
  ['2026-2027-5555', '2026-2027-5555'],
  ['temporada 2026-2027 a las 10:30', 'temporada 2026-2027 a las 10:30'],
  ['del 2024 2025', 'del 2024 2025'],
  ['cuesta Q150', 'cuesta Q150'],
  ['somos 12 personas', 'somos 12 personas'],
  ['mirá youtube.com/watch?v=a23456789b', 'mirá youtube.com/watch?v=a23456789b'],
  ['https://ejemplo.com/55551234 y www.ejemplo.com/22334455', 'https://ejemplo.com/55551234 y www.ejemplo.com/22334455'],
  ['Expediente 123456789012', 'Expediente 123456789012'],
  ['', ''],
];

/** Lo que se escribe → a qué manda (null: pasa). */
export const CASOS_DE_CHATS: [string, ContactoExpuesto | null][] = [
  ['unite: chat.whatsapp.com/AbC123', 'grupo'],
  ['https://whatsapp.com/channel/0029Va', 'grupo'],
  ['canal t.me/fiestasgt', 'grupo'],
  ['telegram.me/fiestasgt', 'grupo'],
  ['https://discord.gg/xyz', 'grupo'],
  ['discord.com/invite/xyz', 'grupo'],
  ['https://wa.me/50255551234', 'telefono'],
  ['WA.ME/50255551234', 'telefono'],
  ['api.whatsapp.com/send?phone=50255551234', 'telefono'],
  ['https://instagram.com/doragt', null],
  ['https://youtube.com/watch?v=1', null],
  ['Mi portafolio: art.me/ana', null],
  ['Llamame al 5555 1234', null],
];

/** El enlace de un virtual → a qué manda (null: se guarda igual). Los números de Zoom o Teams no son teléfonos. */
export const CASOS_DE_ENLACES_VIRTUALES: [string, ContactoExpuesto | null][] = [
  ['https://us02web.zoom.us/j/85551234567?pwd=Ab12', null],
  ['https://meet.google.com/abc-defg-hij', null],
  ['https://teams.microsoft.com/l/meetup-join/19%3a55551234', null],
  ['https://discord.com/channels/123/456', null],
  ['https://wa.me/50255551234', 'telefono'],
  ['https://api.whatsapp.com/send?phone=50255551234', 'telefono'],
  ['https://chat.whatsapp.com/AbC123', 'grupo'],
  ['https://discord.gg/xyz', 'grupo'],
  ['https://t.me/fiestasgt', 'grupo'],
];

/** Lo que hace falta → ¿se guarda? Sin números, sin enlaces y sin chats. */
export const CASOS_DE_LO_QUE_HACE_FALTA: [string, boolean][] = [
  ['balón', true],
  ['tablero de ajedrez', true],
  ['pelota y conos', true],
  ['2 balones', false],
  ['ana@correo', false],
  ['www.tienda', false],
  ['chat.whatsapp.com', false],
  ['t.me', false],
  ['discord.gg', false],
  ['telegram.dog', false],
];
