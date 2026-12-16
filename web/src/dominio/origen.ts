/**
 * DE DÓNDE LLEGAN (reglas): el "?de=tiktok" de los enlaces de la bio y de los videos. Sirve para contar
 * gente que llega, no vistas. Se guarda una hora en una cookie y se anota una vez, al crear el perfil.
 * Ojo: "de" también lleva el código de "Te invitó Ana" (dominio/invitaciones.ts); los orígenes son una lista cerrada.
 */

const ORIGENES = ['tiktok', 'instagram', 'whatsapp', 'otro'] as const;
export type Origen = (typeof ORIGENES)[number];

/** El origen, si está en la lista; cualquier otra cosa no cuenta. */
export function leerOrigen(valor: unknown): Origen | null {
  return ORIGENES.find((o) => o === valor) ?? null;
}

/** Las páginas que se abren sin cuenta desde un video o la bio: /se-arma y unas ganas. */
const PAGINA_CON_ORIGEN = /^\/(se-arma|eventos\/[0-9a-f-]{36})$/;

/** De dónde viene esta visita, si la página es una de las que se comparten afuera. */
export function origenDeLaVisita(ruta: string, de: unknown): Origen | null {
  return PAGINA_CON_ORIGEN.test(ruta) ? leerOrigen(de) : null;
}

/** La cookie que recuerda el origen mientras la persona crea su cuenta. Dura lo mismo que la de volver: una hora. */
export const COOKIE_ORIGEN = 'dora_origen';

/** De las personas que llegaron por un enlace en los últimos 30 días, hasta dónde siguieron. */
export type ConteosDeOrigen = { perfiles: number; seSumaron: number; llegaron: number };
