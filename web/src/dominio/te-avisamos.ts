/**
 * TE AVISAMOS (reglas, ítem s24-1): qué aviso sale al teléfono aunque DORA esté cerrada.
 * Pocos y útiles: solo tres tipos, máximo 2 por persona al día y nunca de noche.
 * Nunca promoción ni marcas. Estudiantes de 13 a 17, solo lo de su institución.
 * El permiso de cada teléfono vive en la tabla suscripciones_aviso (migración
 * 20261211150000_suscripciones_aviso.sql); el envío llega en el ítem s24-3.
 */
import type { TipoAviso } from './avisos';
import { DESFASE_GUATEMALA_MS } from './calendario';

/** Se armó · ¿Seguís yendo mañana? · Faltan pocas en unas ganas donde ya está. */
export const TIPOS_QUE_LLEGAN_AL_TELEFONO = ['se_armo', 'seguis_yendo', 'faltan_2'] as const satisfies readonly TipoAviso[];

export const MAXIMO_AL_DIA = 2;
/** De 22:00 a 6:59 (hora de Guatemala) no sale nada. */
export const HORA_EN_QUE_SE_CALLA = 22;
export const HORA_EN_QUE_VUELVE = 7;

export type AvisoAlTelefono = {
  tipo: string;
  /** true si el encuentro es de la institución de la persona (solo importa a estudiantes). */
  esDeSuInstitucion: boolean;
};

export type QuienRecibe = {
  /** Avisos al teléfono que ya le salieron hoy (día de Guatemala). */
  enviadosHoy: number;
  esEstudiante: boolean;
};

/** La hora en Guatemala (0 a 23): siempre UTC−6. */
export function horaEnGuatemala(ahora: Date): number {
  return new Date(ahora.getTime() + DESFASE_GUATEMALA_MS).getUTCHours();
}

/** true si es hora de silencio (de noche no se molesta a nadie). */
export function esDeNoche(ahora: Date): boolean {
  const hora = horaEnGuatemala(ahora);
  return hora >= HORA_EN_QUE_SE_CALLA || hora < HORA_EN_QUE_VUELVE;
}

function esTipoQueLlega(tipo: string): boolean {
  return (TIPOS_QUE_LLEGAN_AL_TELEFONO as readonly string[]).includes(tipo);
}

/** true solo si este aviso puede salir ahora al teléfono de esta persona. */
export function quePushSeEnvia(aviso: AvisoAlTelefono, quien: QuienRecibe, ahora: Date = new Date()): boolean {
  if (!esTipoQueLlega(aviso.tipo)) return false;
  if (quien.esEstudiante && !aviso.esDeSuInstitucion) return false;
  if (quien.enviadosHoy >= MAXIMO_AL_DIA) return false;
  return !esDeNoche(ahora);
}
