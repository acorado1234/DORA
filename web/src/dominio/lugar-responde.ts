/**
 * EL LUGAR RESPONDE (reglas, s25-1): el café o parque que recibe "Avisale al lugar" confirma con un toque
 * desde /lugar/CODIGO. La base guarda solo el hash del código y una sola respuesta
 * (migración 20270105030000_lugar_responde.sql). Aquí: qué se dice y qué otros lugares se ofrecen.
 * Nunca "respalda", "aliado" ni "verificado": solo lo que de verdad pasó.
 */

export const RESPUESTAS_DEL_LUGAR = ['los_esperamos', 'hoy_no'] as const;
export type RespuestaDelLugar = (typeof RESPUESTAS_DEL_LUGAR)[number];

/** Cuántos lugares se ofrecen cuando el lugar dice "Hoy no podemos". */
export const MAXIMO_DE_ALTERNATIVAS = 3;

export function esRespuestaDelLugar(valor: unknown): valor is RespuestaDelLugar {
  return RESPUESTAS_DEL_LUGAR.includes(valor as RespuestaDelLugar);
}

/** Lo que ven quien organiza y quienes van. Sin respuesta, nada. */
export function textoDelLugar(respuesta: string | null): string | null {
  if (respuesta === 'los_esperamos') return 'El lugar respondió: los esperan';
  if (respuesta === 'hoy_no') return 'El lugar respondió que hoy no puede';
  return null;
}

export type LugarDelCatalogo = { id: string; nombre: string; zona: string | null; activo: boolean };

const mismaZona = (a: string | null, b: string | null) =>
  !!a && !!b && a.trim().toLocaleLowerCase('es') === b.trim().toLocaleLowerCase('es');

/**
 * Con "Hoy no podemos": hasta 3 lugares activos del catálogo en la misma zona, sin el que dijo que no.
 * Sin zona o sin lugares en esa zona, lista vacía (la pantalla no inventa ninguno).
 */
export function lugaresAlternativos(zona: string | null, catalogo: LugarDelCatalogo[], sinEste: string | null = null): LugarDelCatalogo[] {
  return catalogo
    .filter((l) => l.activo && l.id !== sinEste && mismaZona(l.zona, zona))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .slice(0, MAXIMO_DE_ALTERNATIVAS);
}
