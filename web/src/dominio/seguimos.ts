/**
 * ¿SEGUIMOS? (s71-1): cuándo una comunidad está callada y qué se le propone a quien la organiza.
 * Callada = su último encuentro armado empezó hace 14 días o más, no tiene ganas abiertas y ya tuvo
 * 2 encuentros hechos o más. Se avisa como mucho una vez por semana por comunidad.
 * La base usa los mismos números (migración 20270104030000_seguimos.sql: avisar_si_esta_callada).
 */
import { diaDeLaSemana } from './eventos';

/** Días sin nada armado para que una comunidad cuente como callada. */
export const DIAS_DE_SILENCIO = 14;
/** Encuentros hechos que necesita una comunidad para que valga la pena avisar. */
export const ENCUENTROS_HECHOS_MINIMOS = 2;
/** Días entre un aviso y el siguiente de la misma comunidad. */
export const DIAS_ENTRE_AVISOS = 7;

const DIA_MS = 86_400_000;

export type ComunidadParaSeguimos = {
  /** Cuándo empezó su último encuentro armado; null si nunca se armó nada. */
  ultimaArmadaEn: Date | null;
  /** Ganas por venir, sin cancelar. */
  ganasAbiertas: number;
  /** Encuentros que se armaron y ya pasaron. */
  encuentrosHechos: number;
};

const diasDesde = (fecha: Date, ahora: Date) => (ahora.getTime() - fecha.getTime()) / DIA_MS;

export function estaCallada(c: ComunidadParaSeguimos, ahora: Date = new Date()): boolean {
  return c.ultimaArmadaEn !== null
    && diasDesde(c.ultimaArmadaEn, ahora) >= DIAS_DE_SILENCIO
    && c.ganasAbiertas === 0
    && c.encuentrosHechos >= ENCUENTROS_HECHOS_MINIMOS;
}

/** `ultimoAvisoEn`: el último aviso '¿Seguimos?' de esa comunidad a esa persona, o null. */
export function puedeAvisarSeguimos(ultimoAvisoEn: Date | null, ahora: Date = new Date()): boolean {
  return ultimoAvisoEn === null || diasDesde(ultimoAvisoEn, ahora) >= DIAS_ENTRE_AVISOS;
}

/** "En Ajedrez Z10 fueron 6 la última vez. ¿Armamos el sábado?" (el mismo día de la semana del último). */
export function textoSeguimos(comunidad: string, llegaron: number, ultimaArmadaEn: Date): string {
  const antes = llegaron >= 2 ? `fueron ${llegaron} la última vez` : 'ya se armó antes';
  return `En ${comunidad} ${antes}. ¿Armamos el ${diaDeLaSemana(ultimaArmadaEn)}?`;
}
