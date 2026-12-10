/**
 * TODOS LOS JUEVES (reglas): unas ganas que se repiten solas cada semana, con un toque.
 * Una comunidad es "ganas que se repiten": quien organizó un encuentro que salió bien (3 o más
 * llegadas verificadas) puede dejarle un ritmo semanal. DORA nunca publica sola: cada semana deja
 * listo UN borrador (mismo día y hora de Guatemala, mismo lugar del catálogo) y quien organiza toca
 * confirmar. "Esta semana no" salta una sin romper el ritmo; con 2 semanas seguidas sin armarse,
 * el ritmo se pausa y "¿Seguimos?" toma el relevo. Las reglas de fuego son las de siempre: el
 * borrador pasa por validarEvento y los mínimos según riesgo (dominio/minimos.ts).
 * Guatemala no cambia de horario, así que "una semana" son siempre 7 × 24 h.
 */
import { aceptaInscripciones, copiarGanasParaRepetir, decisionPara, estaPublicada, terminaEn, type DatosEvento, type EventoParaReglas } from './eventos';

export const SEMANA_MS = 7 * 24 * 3_600_000;
/** Llegadas verificadas ("Ya llegué") que hacen falta para ofrecer "Hacerlo cada semana". */
export const LLEGADAS_PARA_RITMO = 3;
/** Semanas seguidas sin armarse que pausan el ritmo. */
export const SEMANAS_PARA_PAUSAR = 2;

export type EstadoRitmo = 'semanal' | 'pausado';

export const TEXTOS_RITMO = {
  boton: 'Hacerlo cada semana',
  confirmar: 'Sí, armalo',
  saltar: 'Esta semana no',
  pausado: 'Pausamos el ritmo: van dos semanas sin armarse. Cuando quieran, lo retoman con un toque.',
  otroLugar: 'Ese lugar ya no está en el mapa. Elegí otro y lo armamos igual.',
} as const;

/** "Hacerlo cada semana" solo para quien organizó, cuando ya terminó, no se canceló y llegaron 3 o más. */
export function puedeHacerloCadaSemana(
  e: Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin' | 'cancelado'>,
  quien: { organizo: boolean; llegadasVerificadas: number },
  ahora: Date = new Date(),
): boolean {
  return quien.organizo && !e.cancelado && ahora >= terminaEn(e) && quien.llegadasVerificadas >= LLEGADAS_PARA_RITMO;
}

/**
 * La próxima fecha del ritmo: misma hora, de semana en semana desde la última vez, la primera que
 * todavía deja tiempo para decidir. Cada "Esta semana no" la corre una semana más.
 */
export function proximaFechaDelRitmo(
  ultimaVez: Date,
  modalidad: EventoParaReglas['modalidad'],
  ahora: Date = new Date(),
  saltadas = 0,
): Date {
  let fecha = new Date(ultimaVez.getTime() + SEMANA_MS);
  while (decisionPara(modalidad, fecha) <= ahora) fecha = new Date(fecha.getTime() + SEMANA_MS);
  return new Date(fecha.getTime() + Math.max(0, saltadas) * SEMANA_MS);
}

/** Cuántas semanas del ritmo ya pasaron su hora de decidir sin que se armara nada desde la última vez. */
export function semanasSinArmar(ultimaVez: Date, modalidad: EventoParaReglas['modalidad'], ahora: Date = new Date()): number {
  let semanas = 0;
  let fecha = new Date(ultimaVez.getTime() + SEMANA_MS);
  while (decisionPara(modalidad, fecha) <= ahora) {
    semanas += 1;
    fecha = new Date(fecha.getTime() + SEMANA_MS);
  }
  return semanas;
}

/**
 * Con 2 semanas seguidas sin armarse, el ritmo se pausa (nunca se vuelve obligación). Las semanas
 * saltadas con "Esta semana no" fueron una decisión, no un olvido: no cuentan para la pausa.
 */
export function estadoDelRitmo(
  ultimaVez: Date,
  modalidad: EventoParaReglas['modalidad'],
  ahora: Date = new Date(),
  saltadas = 0,
): EstadoRitmo {
  const olvidadas = semanasSinArmar(ultimaVez, modalidad, ahora) - Math.max(0, saltadas);
  return olvidadas >= SEMANAS_PARA_PAUSAR ? 'pausado' : 'semanal';
}

export type BorradorDelRitmo = { datos: Partial<DatosEvento>; fecha: Date; elegirOtroLugar: boolean };

/**
 * El borrador de la semana: lo mismo que "¿Repetimos?" (qué, cuánto dura, desde cuántos, lugar) en la
 * próxima fecha del ritmo. Si el lugar ya no está en el catálogo, va sin lugar y pide elegir otro.
 * Solo llena el formulario: nada se publica sin el toque de quien organiza.
 */
export function borradorDelRitmo(
  ultima: Parameters<typeof copiarGanasParaRepetir>[0],
  lugaresDelCatalogo: ReadonlySet<string>,
  ahora: Date = new Date(),
  saltadas = 0,
): BorradorDelRitmo {
  const fecha = proximaFechaDelRitmo(ultima.iniciaEn, ultima.modalidad, ahora, saltadas);
  const datos = copiarGanasParaRepetir({ ...ultima, iniciaEn: new Date(fecha.getTime() - SEMANA_MS) }, new Date(0));
  const elegirOtroLugar = ultima.modalidad === 'presencial' && (!ultima.lugarId || !lugaresDelCatalogo.has(ultima.lugarId));
  if (elegirOtroLugar) datos.lugarId = '';
  return { datos, fecha, elegirOtroLugar };
}

const DIA_LARGO = new Intl.DateTimeFormat('es-GT', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guatemala',
});

function partes(fecha: Date): Record<string, string> {
  return Object.fromEntries(DIA_LARGO.formatToParts(fecha).map((p) => [p.type, p.value]));
}

/** "¿Armamos el jueves 3 de diciembre?" */
export function textoArmamos(fecha: Date): string {
  const p = partes(fecha);
  return `¿Armamos el ${p.weekday} ${p.day} de ${p.month}?`;
}

/** "Se repite el jueves: ¿vas?" — lo ve quien llegó la vez anterior. */
export function textoSeRepite(fecha: Date): string {
  return `Se repite el ${partes(fecha).weekday}: ¿vas?`;
}

/** "Se repite el jueves" se le muestra a quien llegó la vez anterior, si el borrador ya se publicó y no es quien organiza. */
export function veSeRepite(persona: { llegoLaVezAnterior: boolean; organiza: boolean }, publicado: boolean): boolean {
  return publicado && persona.llegoLaVezAnterior && !persona.organiza;
}

/**
 * De las ganas nuevas que vienen de unas a las que la persona llegó, cuáles le muestran "Se repite el …: ¿vas?"
 * en Mi semana: publicadas, que no organice ella, que todavía acepten "Voy" y donde aún no esté apuntada.
 */
export function seRepitenParaMi<T extends EventoParaReglas & { id: string; organizadorId: string; revision: string }>(
  candidatas: T[], perfilId: string, yaEstoy: Set<string>, ahora: Date = new Date(),
): T[] {
  return candidatas.filter((e) =>
    veSeRepite({ llegoLaVezAnterior: true, organiza: e.organizadorId === perfilId }, estaPublicada(e.revision))
    && aceptaInscripciones(e, ahora) && !yaEstoy.has(e.id));
}

/**
 * Qué le toca ver a quien organizó en unas ganas ya pasadas: ofrecer el ritmo, la pregunta de la
 * semana o el aviso de pausa. Si la base dice "semanal" pero ya van dos semanas olvidadas, se
 * muestra pausado (retomarlo es un toque). Nada para quien no organizó ni si todavía no termina.
 */
export function queMostrarDelRitmo(
  e: Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin' | 'cancelado' | 'modalidad'>,
  quien: { organizo: boolean; llegadasVerificadas: number },
  ritmo: { estado: EstadoRitmo; saltadas: number } | null,
  ahora: Date = new Date(),
): 'ofrecer' | EstadoRitmo | null {
  if (!quien.organizo || e.cancelado || ahora < terminaEn(e)) return null;
  if (!ritmo) return puedeHacerloCadaSemana(e, quien, ahora) ? 'ofrecer' : null;
  if (ritmo.estado === 'pausado') return 'pausado';
  return estadoDelRitmo(e.iniciaEn, e.modalidad, ahora, ritmo.saltadas);
}
