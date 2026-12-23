/**
 * "SEGUÍ MI ENCUENTRO" (s66-1): el enlace que una persona le manda a alguien de confianza para que vea,
 * sin cuenta, si ya llegó y si ya está en casa. DORA guarda un código que vence, no el contacto ni el mensaje.
 * Aquí: cuándo vence, si un código tiene forma válida, cómo se lee el estado que da la base y sus textos.
 */
import { horaCorta, terminaEn } from './eventos';

/** El enlace sirve hasta 3 h después de que termina el encuentro. */
export const HORAS_DE_SEGUIMIENTO_DESPUES_DEL_FIN = 3;

/** Los tres estados que devuelve leer_seguimiento. */
export const ESTADOS_DE_SEGUIMIENTO = ['no_llego', 'llego', 'en_casa'] as const;
export type EstadoDeSeguimiento = (typeof ESTADOS_DE_SEGUIMIENTO)[number];

type EncuentroSeguido = { iniciaEn: Date; duracionMin: number };

/** A qué hora deja de servir el enlace. */
export function venceSeguimientoEn(e: EncuentroSeguido): Date {
  return new Date(terminaEn(e).getTime() + HORAS_DE_SEGUIMIENTO_DESPUES_DEL_FIN * 3_600_000);
}

/** ¿El enlace todavía se puede ver? Revocado o vencido, no. */
export function seguimientoVigente(e: EncuentroSeguido, ahora: Date, revocado = false): boolean {
  return !revocado && ahora.getTime() < venceSeguimientoEn(e).getTime();
}

/** El código del enlace: 64 letras de 0-9 y a-f (lo arma la base al azar). */
export function esCodigoDeSeguimiento(texto: string): boolean {
  return /^[0-9a-f]{64}$/.test(texto);
}

/** El estado como lo da la base; cualquier otra cosa no se muestra. */
export function leerEstadoDeSeguimiento(valor: unknown): EstadoDeSeguimiento | null {
  return ESTADOS_DE_SEGUIMIENTO.find((e) => e === valor) ?? null;
}

/** "Todavía no llegó" / "Llegó a las 10:05" / "Dijo que ya está en casa a las 13:20". Sin hora, sin "a las". */
export function textoDelSeguimiento(estado: EstadoDeSeguimiento, hora: Date | null): string {
  const aLas = hora ? ` a las ${horaCorta(hora)}` : '';
  if (estado === 'en_casa') return `Dijo que ya está en casa${aLas}`;
  if (estado === 'llego') return `Llegó${aLas}`;
  return 'Todavía no llegó';
}
