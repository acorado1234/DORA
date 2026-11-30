/**
 * NÚMEROS DEL PERFIL (reglas): s17-1. Cifras grandes que dan confianza ("ha ido a 15 encuentros").
 * Solo cuentan las llegadas VERIFICADAS por el teléfono: una llegada sin verificar no suma.
 * Con menos de 3, la cifra no se muestra. Sin rankings ni comparaciones con otras personas.
 * De 13 a 17: sus números solo los ve esa misma persona (docs/SEGURIDAD.md).
 * Las semanas son de Guatemala (UTC−6, sin cambio de hora) y empiezan el lunes.
 */

export const MINIMO_CIFRA = 3;

const HORAS_GUATEMALA = -6;
const MS_DIA = 24 * 60 * 60 * 1000;
const MS_SEMANA = 7 * MS_DIA;

export type LlegadaParaNumeros = {
  eventoId: string;
  comunidadId: string | null;
  iniciaEn: Date;
  verificada: boolean;
  /** Quienes también llegaron verificados a ese mismo encuentro (sin la persona). */
  coincidieron: string[];
};

export type NumerosDePerfil = { encuentros: number; comunidades: number; personas: number; semanasSeguidas: number };

export type CifraDePerfil = { etiqueta: string; valor: number };

/** La cifra solo se muestra desde 3; con menos, null. */
export function cifraVisible(n: number): number | null {
  return n >= MINIMO_CIFRA ? n : null;
}

/** Número de semana (lunes a domingo, hora de Guatemala) contado desde un lunes fijo. */
export function semanaDeGuatemala(fecha: Date): number {
  const local = fecha.getTime() + HORAS_GUATEMALA * 60 * 60 * 1000;
  const lunesBase = Date.UTC(1970, 0, 5); // 5 ene 1970 fue lunes
  return Math.floor((local - lunesBase) / MS_SEMANA);
}

/**
 * Semanas seguidas moviéndose, hasta hoy. Si esta semana todavía no llegó a nada,
 * la racha sigue viva desde la semana pasada; una semana sin llegadas la corta.
 */
export function semanasSeguidas(fechas: Date[], ahora: Date = new Date()): number {
  const semanas = new Set(fechas.map(semanaDeGuatemala));
  const hoy = semanaDeGuatemala(ahora);
  let semana = semanas.has(hoy) ? hoy : hoy - 1;
  let cuenta = 0;
  while (semanas.has(semana)) {
    cuenta += 1;
    semana -= 1;
  }
  return cuenta;
}

/** Cuenta solo lo verificado; un mismo encuentro repetido suma una vez. */
export function contarNumeros(llegadas: LlegadaParaNumeros[], ahora: Date = new Date()): NumerosDePerfil {
  const verificadas = [...new Map(llegadas.filter((l) => l.verificada).map((l) => [l.eventoId, l])).values()];
  const comunidades = new Set(verificadas.map((l) => l.comunidadId).filter((c): c is string => c !== null));
  const personas = new Set(verificadas.flatMap((l) => l.coincidieron));
  return {
    encuentros: verificadas.length,
    comunidades: comunidades.size,
    personas: personas.size,
    semanasSeguidas: semanasSeguidas(verificadas.map((l) => l.iniciaEn), ahora),
  };
}

const ETIQUETAS: Record<keyof NumerosDePerfil, string> = {
  encuentros: 'Encuentros',
  comunidades: 'Comunidades',
  personas: 'Gente conocida en persona',
  semanasSeguidas: 'Semanas seguidas',
};

/** Lo que se pinta en el perfil: solo cifras de 3 o más; de un estudiante, nada a quien no sea esa persona. */
export function cifrasParaMostrar(numeros: NumerosDePerfil, quienMira: { esLaMismaPersona: boolean; perfilEsEstudiante: boolean }): CifraDePerfil[] {
  if (quienMira.perfilEsEstudiante && !quienMira.esLaMismaPersona) return [];
  return (Object.keys(ETIQUETAS) as (keyof NumerosDePerfil)[])
    .map((clave) => ({ etiqueta: ETIQUETAS[clave], valor: cifraVisible(numeros[clave]) }))
    .filter((c): c is CifraDePerfil => c.valor !== null);
}
