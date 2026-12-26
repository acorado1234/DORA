/**
 * UN RATO (reglas): cuánto dura unas ganas y cómo se dice arriba de la tarjeta.
 * Con desconocidos, en persona, se empieza corto: una hora es fácil de decir que sí
 * y fácil de irse. Si gusta, se quedan más (eso lo decide la gente, no DORA).
 *
 *   un_rato    → 60 min  · "Un rato (1 h)"
 *   buen_rato  → 120 min · "Un buen rato (2 h)"
 *   tarde      → 240 min · "La tarde"
 *
 * Sin SQL: eventos.duracion_min ya existe (15 a 1440 min) y no se edita después de tirar las ganas.
 * Se ve en el selector de 3 chips al armar y en la primera línea de la tarjeta y del detalle.
 */

import type { Modalidad } from './eventos';

export const DURACIONES_DE_RATO = [
  { clave: 'un_rato', minutos: 60, nombre: 'Un rato (1 h)', corto: 'Una hora' },
  { clave: 'buen_rato', minutos: 120, nombre: 'Un buen rato (2 h)', corto: 'Dos horas' },
  { clave: 'tarde', minutos: 240, nombre: 'La tarde', corto: 'La tarde' },
] as const;

export type ClaveDeRato = (typeof DURACIONES_DE_RATO)[number]['clave'];

/** Lo que ya se usa para todo lo demás (virtual, o con gente que ya coincidió). */
export const DURACION_DE_SIEMPRE = 120;

/** Presencial entre desconocidos nace de una hora; lo demás, como siempre. */
export function duracionPorDefecto(modalidad: Modalidad, entreDesconocidos: boolean): number {
  return modalidad === 'presencial' && entreDesconocidos ? DURACIONES_DE_RATO[0].minutos : DURACION_DE_SIEMPRE;
}

/** Cuál de los 3 chips va marcado para esta duración (ninguno si es otra). */
export function claveDeRato(minutos: number): ClaveDeRato | null {
  return DURACIONES_DE_RATO.find((d) => d.minutos === minutos)?.clave ?? null;
}

/** El nombre del chip sin que "(1 h)" se parta en dos líneas: el espacio antes de "h" no se corta. */
export function nombreDeChip(nombre: string): string {
  return nombre.replace(/ h\)$/, '\u00a0h)');
}

/** "Una hora", "Dos horas", "La tarde"; otra duración → "N h" redondeado a la media hora. */
export function nombreCortoDeDuracion(minutos: number): string {
  const conocida = DURACIONES_DE_RATO.find((d) => d.minutos === minutos);
  if (conocida) return conocida.corto;
  const horas = Math.max(0.5, Math.round(minutos / 30) / 2);
  return `${String(horas).replace('.', ',')} h`;
}

const PARTES_GT = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guatemala',
});
const DIAS: Record<string, string> = {
  Monday: 'lunes', Tuesday: 'martes', Wednesday: 'miércoles', Thursday: 'jueves',
  Friday: 'viernes', Saturday: 'sábado', Sunday: 'domingo',
};

/** "7 p. m.", "7:30 p. m.", "12 m." (mediodía), en hora de Guatemala. */
export function horaCorta(horas: number, minutos: number): string {
  if (horas === 12 && minutos === 0) return '12 m.';
  const sufijo = horas < 12 ? 'a. m.' : 'p. m.';
  const h12 = horas % 12 === 0 ? 12 : horas % 12;
  const mm = minutos === 0 ? '' : `:${String(minutos).padStart(2, '0')}`;
  return `${h12}${mm} ${sufijo}`;
}

/** Cuánto dura antes de cuándo: "Una hora · Hoy a las 19:00". */
export function conDuracion(minutos: number, cuando: string): string {
  return `${nombreCortoDeDuracion(minutos)} · ${cuando}`;
}

/** Primera línea de la tarjeta y del detalle: "Una hora · jueves 7 p. m." */
export function textoDeDuracion(minutos: number, iniciaEn: Date): string {
  const partes = Object.fromEntries(PARTES_GT.formatToParts(iniciaEn).map((p) => [p.type, p.value]));
  const horas = Number(partes.hour) % 24;
  const dia = DIAS[partes.weekday] ?? partes.weekday;
  return conDuracion(minutos, `${dia} ${horaCorta(horas, Number(partes.minute))}`);
}
