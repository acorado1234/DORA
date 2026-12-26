/**
 * HORAS DE DORA (reglas): por zona, unas pocas horas fijas de la semana en que conviene tirar ganas,
 * para que la gente coincida ("libertad con dirección", docs/VISION.md). Hora de Guatemala (UTC−6, sin cambio de horario).
 * La base guarda dia_semana (0 = domingo … 6 = sábado) y hora "HH:MM"; máximo 4 activas por zona
 * (migración 20270102030000_horas_dora.sql). Un admin las carga en /admin/horas; arrancan vacías.
 */
import { DESFASE_GUATEMALA_MS } from './calendario';
import { horaCorta } from './duracion';
import { leerZona } from './zonas';

export type HoraDora = { diaSemana: number; hora: string };
export type DatosHoraDora = { zona: string; diaSemana: number; hora: string };
export type ErroresHoraDora = Partial<Record<keyof DatosHoraDora, string>>;

export const DIAS_DE_LA_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const;
export const TOPE_DE_HORAS_POR_ZONA = 4;
/** Si la próxima vez falta menos que esto, se propone la de la semana siguiente: no da tiempo de armarse. */
export const MINUTOS_MINIMOS_PARA_PROPONER = 120;
/** Una fecha "cae" en una hora de DORA si queda a esta distancia o menos. */
export const MINUTOS_DE_HOLGURA = 30;

const MINUTO_MS = 60_000;
const MINUTOS_POR_DIA = 1440;
const MINUTOS_POR_SEMANA = 7 * MINUTOS_POR_DIA;
const HORA_VALIDA = /^([01]\d|2[0-3]):([0-5]\d)(:00)?$/;

/** "10:00" o "10:00:00" (como la devuelve la base) → minutos desde medianoche; null si no es una hora. */
export function minutosDeHora(hora: string): number | null {
  const m = HORA_VALIDA.exec(hora.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Minuto de la semana en Guatemala (0 = domingo 00:00) de un instante. */
function minutoDeLaSemana(fecha: Date): number {
  const local = new Date(fecha.getTime() + DESFASE_GUATEMALA_MS);
  return local.getUTCDay() * MINUTOS_POR_DIA + local.getUTCHours() * 60 + local.getUTCMinutes();
}

function minutoDeLaSemanaDeHora(h: HoraDora): number | null {
  const minutos = minutosDeHora(h.hora);
  return minutos === null ? null : h.diaSemana * MINUTOS_POR_DIA + minutos;
}

/**
 * La próxima vez que toca esa hora de DORA, desde `ahora`. Si hoy ya pasó, la de la semana siguiente;
 * si falta menos de 2 h, también la siguiente (no da tiempo de armarse). null si la hora no es válida.
 */
export function proximaFechaDeHora(h: HoraDora, ahora: Date): Date | null {
  const objetivo = minutoDeLaSemanaDeHora(h);
  if (objetivo === null) return null;
  const inicioDelMinuto = Math.floor(ahora.getTime() / MINUTO_MS) * MINUTO_MS;
  let faltan = (objetivo - minutoDeLaSemana(ahora) + MINUTOS_POR_SEMANA) % MINUTOS_POR_SEMANA;
  if (inicioDelMinuto + faltan * MINUTO_MS - ahora.getTime() < MINUTOS_MINIMOS_PARA_PROPONER * MINUTO_MS) faltan += MINUTOS_POR_SEMANA;
  return new Date(inicioDelMinuto + faltan * MINUTO_MS);
}

/** Si una fecha coincide con alguna hora de DORA: mismo día y hora de Guatemala, con ±30 min de holgura. */
export function caeEnHoraDora(fecha: Date, horas: HoraDora[]): boolean {
  const minuto = minutoDeLaSemana(fecha);
  return horas.some((h) => {
    const objetivo = minutoDeLaSemanaDeHora(h);
    if (objetivo === null) return false;
    const distancia = Math.abs(minuto - objetivo);
    return Math.min(distancia, MINUTOS_POR_SEMANA - distancia) <= MINUTOS_DE_HOLGURA;
  });
}

/** "Sábado 10:00": cómo se nombra una hora de DORA. */
export function textoDeHoraDora(h: HoraDora): string {
  return `${DIAS_DE_LA_SEMANA[h.diaSemana] ?? '¿?'} ${h.hora.slice(0, 5)}`;
}

/** Lo que llega del formulario del panel, ya limpio. */
export function prepararHoraDora(entrada: { zona: string; diaSemana: string; hora: string }): DatosHoraDora {
  const dia = Number(entrada.diaSemana);
  return { zona: entrada.zona.trim(), diaSemana: entrada.diaSemana.trim() === '' ? -1 : dia, hora: entrada.hora.trim().slice(0, 5) };
}

/** Errores del formulario: zona de la lista, un día de la semana y una hora "HH:MM". */
export function validarHoraDora(d: DatosHoraDora): ErroresHoraDora {
  const errores: ErroresHoraDora = {};
  if (!leerZona(d.zona)) errores.zona = 'Elegí una zona de la lista.';
  if (!Number.isInteger(d.diaSemana) || d.diaSemana < 0 || d.diaSemana > 6) errores.diaSemana = 'Elegí un día.';
  if (minutosDeHora(d.hora) === null) errores.hora = 'Escribí la hora, por ejemplo 10:00.';
  return errores;
}

/** Ordena por día (empezando el lunes) y por hora: como se lee una semana. */
export function ordenarHorasDora<T extends HoraDora>(horas: T[]): T[] {
  const clave = (h: T) => ((h.diaSemana + 6) % 7) * MINUTOS_POR_DIA + (minutosDeHora(h.hora) ?? 0);
  return [...horas].sort((a, b) => clave(a) - clave(b));
}

/** Las horas agrupadas por zona (zonas en orden alfabético natural), cada grupo ordenado como una semana. */
export function horasPorZona<T extends HoraDora & { zona: string }>(horas: T[]): { zona: string; horas: T[] }[] {
  const zonas = [...new Set(horas.map((h) => h.zona))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  return zonas.map((zona) => ({ zona, horas: ordenarHorasDora(horas.filter((h) => h.zona === zona)) }));
}

/** Un botón del paso de fecha de "Tengo ganas de…": lo que llena (fecha y hora de Guatemala) y cómo se lee. */
export type BotonDeHoraDora = { fecha: string; hora: string; texto: string };
export const NOTA_HORAS_DORA = 'Aquí se junta más gente.';
export const OTRA_HORA = 'Otra hora';

/**
 * Los botones de las horas de DORA de tu zona, con su próxima fecha ("Sábado 2 · 10 a. m."), de la más cercana a la más lejana.
 * Las horas que no son válidas se saltan. Sin horas, ningún botón: el paso de fecha queda como siempre.
 */
export function botonesDeHorasDora(horas: HoraDora[], ahora: Date): BotonDeHoraDora[] {
  return horas
    .map((h) => proximaFechaDeHora(h, ahora))
    .filter((f): f is Date => f !== null)
    .sort((a, b) => a.getTime() - b.getTime())
    .map((fecha) => {
      const local = new Date(fecha.getTime() + DESFASE_GUATEMALA_MS);
      const [dia, hora] = local.toISOString().slice(0, 16).split('T');
      const texto = `${DIAS_DE_LA_SEMANA[local.getUTCDay()]} ${local.getUTCDate()} · ${horaCorta(local.getUTCHours(), local.getUTCMinutes())}`;
      return { fecha: dia, hora, texto };
    });
}
