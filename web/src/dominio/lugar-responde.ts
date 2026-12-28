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
export function lugaresAlternativos<T extends LugarDelCatalogo>(zona: string | null, catalogo: T[], sinEste: string | null = null): T[] {
  return catalogo
    .filter((l) => l.activo && l.id !== sinEste && mismaZona(l.zona, zona))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .slice(0, MAXIMO_DE_ALTERNATIVAS);
}

// ===== La página del lugar (s25-2) =====

export const RUTA_DEL_LUGAR = '/lugar';

/** El código que lleva el enlace: 64 letras hexadecimales, igual que lo exige la base. */
export function esCodigoDelLugar(codigo: string): boolean {
  return /^[0-9a-f]{64}$/.test(codigo);
}

export function rutaDelLugar(codigo: string): string {
  return `${RUTA_DEL_LUGAR}/${codigo}`;
}

/** El mensaje de "Avisale al lugar" con su enlace al final. Sin enlace (la base no lo dio), el mensaje de siempre. */
export function textoConEnlaceDelLugar(texto: string, enlace: string | null): string {
  return enlace ? `${texto} Para confirmar con un toque: ${enlace}` : texto;
}

export const TEXTO_ENLACE_DEL_LUGAR_VENCIDO = 'Este enlace ya no sirve.';
export const TEXTO_ENLACE_DEL_LUGAR_VENCIDO_DETALLE = 'El encuentro ya pasó o el enlace cambió. Si te escribieron de nuevo, abrí el enlace más reciente.';
export const TEXTO_ESTE_ENLACE_ES_PARA_EL_LUGAR = 'Este enlace es para el lugar: mandáselo y que ellos respondan.';

/** Lo que ve el lugar cuando ya respondió (o recién respondió). */
export function textoYaRespondio(respuesta: RespuestaDelLugar): string {
  return respuesta === 'los_esperamos' ? 'Listo: les avisamos que los esperan. ¡Gracias!' : 'Listo: les avisamos que hoy no pueden. ¡Gracias!';
}

/** Cómo se llama cada botón de la página del lugar. */
export const BOTON_DEL_LUGAR: Record<RespuestaDelLugar, string> = { los_esperamos: 'Los esperamos', hoy_no: 'Hoy no podemos' };

/** "Probemos otro lugar" lo ve solo quien organiza y solo cuando el lugar dijo que hoy no. */
export function tocaProbarOtroLugar(respuesta: string | null, organizo: boolean): boolean {
  return organizo && respuesta === 'hoy_no';
}
