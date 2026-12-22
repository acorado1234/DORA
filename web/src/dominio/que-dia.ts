/**
 * PIEZA · ¿QUÉ DÍA LES QUEDA? (s63-1): las reglas de la votación del día, antes de armar unas ganas.
 * Votar no es apuntarse: al cerrar, quien la propuso arma unas ganas normales con el día ganador.
 * Igual a la base (proponer_dias, votar_dias, dias_de). El estado se calcula al leer: no hace falta despertador.
 */
import { decisionPara } from './eventos';

/** Horarios por votación: ni uno solo (no es votación) ni más de 3 (cuesta decidir). */
export const OPCIONES_DE_DIA = { minimo: 2, maximo: 3 } as const;
/** El primer horario tiene que ser en 3 días o más: así queda tiempo para votar y para armar. */
export const HORAS_MINIMAS_AL_PRIMER_HORARIO = 72;
/** La votación dura como mucho 3 días… */
export const DIAS_MAXIMOS_DE_VOTACION = 3;
/** …y cierra al menos 48 h antes del primer horario, para que quede tiempo de armar las ganas. */
export const HORAS_DE_CIERRE_ANTES_DEL_PRIMER_HORARIO = 48;
/** Votaciones abiertas a la vez por persona. */
export const MAXIMO_DE_VOTACIONES_ABIERTAS = 2;

const HORA = 3_600_000;

export interface OpcionDeDia {
  id: string;
  iniciaEn: Date;
  /** Cuántas personas lo marcaron (nunca quiénes). */
  votos: number;
}

export interface VotacionDeDia {
  cierraEn: Date;
  /** Las ganas que se armaron con el día ganador; null mientras no se arman. */
  eventoId: string | null;
  /** ¿Votó alguien además de quien la propuso? */
  votaronOtros: boolean;
  opciones: OpcionDeDia[];
}

export type EstadoDeVotacion = 'abierta' | 'por_armar' | 'armada' | 'vencida';

/** Cuándo cierra: lo que pase antes entre 3 días después de crearla y 48 h antes del primer horario. */
export function cierreDeVotacion(creada: Date, horarios: Date[]): Date {
  const primero = Math.min(...horarios.map((h) => h.getTime()));
  return new Date(Math.min(creada.getTime() + DIAS_MAXIMOS_DE_VOTACION * 24 * HORA, primero - HORAS_DE_CIERRE_ANTES_DEL_PRIMER_HORARIO * HORA));
}

/** El horario con más votos; si empatan, el más temprano. Si nadie más que quien la propuso votó, ninguno. */
export function diaGanador(v: Pick<VotacionDeDia, 'votaronOtros' | 'opciones'>): OpcionDeDia | null {
  if (!v.votaronOtros) return null;
  const ordenadas = [...v.opciones].sort((a, b) => b.votos - a.votos || a.iniciaEn.getTime() - b.iniciaEn.getTime());
  const ganador = ordenadas[0];
  return ganador && ganador.votos > 0 ? ganador : null;
}

/** abierta → por armar (ganó un día que todavía da tiempo) → armada; o vencida (sin ganador o ya no da tiempo). */
export function estadoDeVotacion(v: VotacionDeDia, ahora: Date = new Date()): EstadoDeVotacion {
  if (v.eventoId) return 'armada';
  if (ahora < v.cierraEn) return 'abierta';
  const ganador = diaGanador(v);
  if (!ganador || decisionPara('presencial', ganador.iniciaEn) <= ahora) return 'vencida';
  return 'por_armar';
}
