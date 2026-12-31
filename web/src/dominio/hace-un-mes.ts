/**
 * HACE UN MES (dominio, s77-1): qué recuerdo vuelve al Inicio un mes después de un encuentro, para
 * invitar a repetirlo. Solo uno, solo si sigue siendo lo último que la persona hizo en DORA, con foto
 * y sin estudiantes de por medio. Si nada cumple, null: nunca una tarjeta vacía. Sin React ni Supabase.
 */
import { diaEnGuatemala } from './salidas';
import { rutaParaSeguir } from './seguimos';

/** Las tarjetas que se pueden cerrar con la X (la misma lista que la migración 20270109030000_tarjetas_cerradas). */
export const TIPOS_DE_TARJETA = ['hace_un_mes', 'segunda_vez'] as const;
export type TipoDeTarjeta = (typeof TIPOS_DE_TARJETA)[number];

/** Ventana del recuerdo, en días de calendario de Guatemala desde el encuentro. */
export const DIAS_DESDE = 25;
export const DIAS_HASTA = 35;
/** Con menos de esto, la tarjeta no dice cuántos fueron. */
export const MINIMO_PARA_CONTAR = 3;

export type LlegadaParaRecuerdo = {
  eventoId: string;
  titulo: string;
  lugar: string | null;
  comunidadSlug: string | null;
  iniciaEn: Date;
  verificada: boolean;
  cancelado: boolean;
  /** La comunidad de esas ganas es un colegio verificado (v1: nada de recuerdos con estudiantes). */
  deColegio: boolean;
  /** Fotos del encuentro que se pueden ver (no ocultas). */
  fotosVisibles: number;
  /** Personas con "Ya llegué" verificado en ese encuentro. */
  llegaron: number;
};

const MS_POR_DIA = 86_400_000;

/** Días de calendario (hora de Guatemala) entre el encuentro y hoy. */
export function diasDesde(fecha: Date, ahora: Date): number {
  return Math.round((Date.parse(diaEnGuatemala(ahora)) - Date.parse(diaEnGuatemala(fecha))) / MS_POR_DIA);
}

/**
 * El recuerdo que vuelve hoy, o null. Se mira solo la llegada más nueva (las canceladas no cuentan):
 * si después hubo otra, la persona ya volvió y no hace falta. Esa llegada tiene que ser verificada,
 * de hace 25 a 35 días, no cerrada con la X, con al menos una foto visible y no de un colegio.
 */
export function recuerdoDeHaceUnMes(
  llegadas: LlegadaParaRecuerdo[],
  cerradas: ReadonlySet<string>,
  ahora: Date = new Date(),
): LlegadaParaRecuerdo | null {
  const ultima = llegadas
    .filter((l) => !l.cancelado && l.iniciaEn.getTime() <= ahora.getTime())
    .sort((a, b) => b.iniciaEn.getTime() - a.iniciaEn.getTime())[0];
  if (!ultima || !ultima.verificada || ultima.deColegio || ultima.fotosVisibles < 1) return null;
  if (cerradas.has(ultima.eventoId)) return null;
  const dias = diasDesde(ultima.iniciaEn, ahora);
  return dias >= DIAS_DESDE && dias <= DIAS_HASTA ? ultima : null;
}

/** "Hace un mes: Ajedrez en Café Luna (fueron 6)". Sin lugar, sin " en …"; con menos de 3, sin cifra. */
export function textoDeHaceUnMes(recuerdo: Pick<LlegadaParaRecuerdo, 'titulo' | 'lugar' | 'llegaron'>): string {
  const donde = recuerdo.lugar ? ` en ${recuerdo.lugar}` : '';
  const cuantos = recuerdo.llegaron >= MINIMO_PARA_CONTAR ? ` (fueron ${recuerdo.llegaron})` : '';
  return `Hace un mes: ${recuerdo.titulo}${donde}${cuantos}`;
}

/** "Repetirlo": el mismo "Tengo ganas de…" ya llenado de ¿Seguimos? (mínimos, lugar del catálogo y revisión de siempre). Sin comunidad, null y no hay tarjeta. */
export function rutaParaRepetirlo(recuerdo: Pick<LlegadaParaRecuerdo, 'eventoId' | 'comunidadSlug'>): string | null {
  return recuerdo.comunidadSlug ? rutaParaSeguir(recuerdo.comunidadSlug, recuerdo.eventoId) : null;
}
