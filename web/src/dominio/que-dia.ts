/**
 * PIEZA · ¿QUÉ DÍA LES QUEDA? (s63-1): las reglas de la votación del día, antes de armar unas ganas.
 * Votar no es apuntarse: al cerrar, quien la propuso arma unas ganas normales con el día ganador.
 * Igual a la base (proponer_dias, votar_dias, dias_de). El estado se calcula al leer: no hace falta despertador.
 */
import { cuandoEs, decisionPara, diaDeFecha, FECHA_GT, HORA_GT, horaCorta, type DatosEvento } from './eventos';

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

// ===== En pantalla (s63-2) =====

/** Lo que dice el título: "¿Qué día les queda para <título>?". */
export const TITULO_DE_VOTACION = { minimo: 3, maximo: 80 } as const;
export const VOTAR_NO_APUNTA = 'Votar no te apunta: cuando haya día, te avisamos.';

export interface OpcionVista extends OpcionDeDia {
  /** ¿La marqué yo? */
  mia: boolean;
}

export interface VotacionVista extends VotacionDeDia {
  id: string;
  titulo: string;
  /** ¿La propuse yo? */
  propuse: boolean;
  opciones: OpcionVista[];
}

/** Un toque marca o desmarca un horario: el número cambia al instante, antes de que conteste la base. */
export function marcarOpcion(v: VotacionVista, opcionId: string): VotacionVista {
  return {
    ...v,
    opciones: v.opciones.map((o) => (o.id === opcionId ? { ...o, mia: !o.mia, votos: Math.max(0, o.votos + (o.mia ? -1 : 1)) } : o)),
  };
}

/** Los horarios que quedan marcados por mí, para mandarle a la base (reemplaza lo mío). */
export function misOpciones(v: VotacionVista): string[] {
  return v.opciones.filter((o) => o.mia).map((o) => o.id);
}

/** "Nadie todavía", "Va 1", "Van 3". */
export function textoDeVan(votos: number): string {
  if (votos <= 0) return 'Nadie todavía';
  return votos === 1 ? 'Va 1' : `Van ${votos}`;
}

/** Lo que lee un lector de pantalla en cada botón: día, hora, cuántas personas y si está marcado. */
export function etiquetaDeOpcion(o: OpcionVista): string {
  const personas = o.votos === 1 ? '1 persona' : `${o.votos} personas`;
  return `${diaDeFecha(o.iniciaEn)} a las ${horaCorta(o.iniciaEn)}, ${personas}${o.mia ? ', marcado por vos' : ''}`;
}

/** "Se decide hoy a las 18:00", "mañana a las…" o "el jue 7 ene a las…" (hora de Guatemala). */
export function textoDeCierre(cierraEn: Date, ahora: Date = new Date()): string {
  const cuando = cuandoEs(cierraEn, ahora);
  if (cuando.startsWith('Hoy') || cuando.startsWith('Mañana')) return `Se decide ${cuando.charAt(0).toLowerCase()}${cuando.slice(1)}`;
  return `Se decide el ${diaDeFecha(cierraEn)} a las ${horaCorta(cierraEn)}`;
}

/** Lo que dice la tarjeta cuando ya no se vota. */
export function textoDeVotacionCerrada(v: VotacionVista, ahora: Date = new Date()): string | null {
  const estado = estadoDeVotacion(v, ahora);
  if (estado === 'abierta') return null;
  if (estado === 'armada') return 'Ya hay día: las ganas están en «Lo que viene».';
  const ganador = diaGanador(v);
  if (estado === 'por_armar' && ganador) {
    const personas = ganador.votos === 1 ? '1 persona' : `${ganador.votos} personas`;
    return `Ganó el ${diaDeFecha(ganador.iniciaEn)} a las ${horaCorta(ganador.iniciaEn)}: les queda a ${personas}.`;
  }
  return 'Ya cerró y no salió un día. Podés tirar las ganas con el día que te quede.';
}

export type ErroresDeVotacion = { titulo?: string; horarios?: string };

/** Lo mismo que revisa la base al proponer: título de 3 a 80, 2 o 3 horarios distintos y el primero en 3 días o más. */
export function validarVotacion(titulo: string, horarios: (Date | null)[], ahora: Date = new Date()): ErroresDeVotacion {
  const errores: ErroresDeVotacion = {};
  const largo = titulo.trim().length;
  if (largo < TITULO_DE_VOTACION.minimo || largo > TITULO_DE_VOTACION.maximo) errores.titulo = `Contá qué quieren hacer en ${TITULO_DE_VOTACION.minimo} a ${TITULO_DE_VOTACION.maximo} letras.`;
  const llenos = horarios.filter((h): h is Date => h !== null);
  const distintos = new Set(llenos.map((h) => h.getTime())).size;
  if (llenos.length < OPCIONES_DE_DIA.minimo || llenos.length > OPCIONES_DE_DIA.maximo || distintos !== llenos.length) {
    errores.horarios = 'Poné 2 o 3 horarios distintos, con día y hora.';
  } else if (Math.min(...llenos.map((h) => h.getTime())) < ahora.getTime() + HORAS_MINIMAS_AL_PRIMER_HORARIO * HORA) {
    errores.horarios = 'El primer horario tiene que ser en 3 días o más, para que dé tiempo de votar y de armar.';
  }
  return errores;
}

// ===== Armar con el día ganador (s63-3) =====

/** Quien propuso arma; si 48 h después del cierre nadie la armó, también quien votó el día ganador (s63-4). */
export const HORAS_PARA_QUE_LA_TOME_OTRA = 48;
export const NADIE_LA_ARMO = 'Nadie la armó todavía. ¿La armás vos?';

/** ¿Ya me toca tomarla? Votaste el día ganador y pasaron 48 h del cierre sin que quien la propuso la armara. */
export function puedoTomarVotacion(v: VotacionVista, ahora: Date = new Date()): boolean {
  if (v.propuse || estadoDeVotacion(v, ahora) !== 'por_armar') return false;
  const ganador = diaGanador(v);
  const voteElGanador = v.opciones.some((o) => o.id === ganador?.id && o.mia);
  return voteElGanador && ahora.getTime() >= v.cierraEn.getTime() + HORAS_PARA_QUE_LA_TOME_OTRA * HORA;
}

/** Arma quien la propuso, mientras el día ganador todavía deja decidir a tiempo; o quien la puede tomar. */
export function puedeArmarVotacion(v: VotacionVista, ahora: Date = new Date()): boolean {
  return (v.propuse && estadoDeVotacion(v, ahora) === 'por_armar') || puedoTomarVotacion(v, ahora);
}

/** "Tengo ganas de…" arranca con el título y el día ganador: solo falta el lugar. */
export function llenarDesdeVotacion(v: VotacionVista, ahora: Date = new Date()): Partial<DatosEvento> | null {
  const ganador = puedeArmarVotacion(v, ahora) ? diaGanador(v) : null;
  if (!ganador) return null;
  return { modalidad: 'presencial', titulo: v.titulo, fecha: FECHA_GT.format(ganador.iniciaEn), hora: HORA_GT.format(ganador.iniciaEn) };
}
