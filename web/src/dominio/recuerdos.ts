/**
 * RECUERDOS (reglas): cuándo y cuántas fotos de un encuentro se pueden subir, y dónde se guardan.
 * La base revisa lo mismo (migración 20261103010000_recuerdos.sql): sube solo quien llegó,
 * desde que las ganas terminan hasta 7 días después, máximo 3 por persona y ganas, y nunca
 * en una comunidad de institución. Los archivos van al bucket privado "recuerdos".
 */

import { diaDeFecha, estaPublicada, type EventoParaReglas, terminaEn } from './eventos';

export const DIAS_PARA_SUBIR_RECUERDOS = 7;
export const RECUERDOS_POR_PERSONA = 3;
export const BYTES_MAXIMOS_RECUERDO = 1_048_576;

/** Los únicos formatos que viajan: los que sale de preparar la foto en el teléfono. */
export const TIPOS_DE_FOTO = ['image/jpeg', 'image/webp'] as const;
export type TipoDeFoto = (typeof TIPOS_DE_FOTO)[number];

export function esTipoDeFoto(tipo: string): tipo is TipoDeFoto {
  return (TIPOS_DE_FOTO as readonly string[]).includes(tipo);
}

type EventoParaRecuerdos = Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin' | 'cancelado'> & { esDeInstitucion: boolean };

/** La ventana para subir: desde que terminan hasta 7 días después. */
export function estaEnVentanaDeRecuerdos(e: Pick<EventoParaReglas, 'iniciaEn' | 'duracionMin'>, ahora: Date = new Date()): boolean {
  const desde = terminaEn(e).getTime();
  const hasta = desde + DIAS_PARA_SUBIR_RECUERDOS * 86_400_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}

/** Cuántas fotos más puede subir esta persona (nunca menos de 0). */
export function recuerdosQueQuedan(yaSubidos: number): number {
  return Math.max(0, RECUERDOS_POR_PERSONA - yaSubidos);
}

/** Igual que la base: llegaste, ya terminaron (7 días o menos), no se cancelaron, no son de institución y te quedan fotos. */
export function puedeSubirRecuerdo(e: EventoParaRecuerdos, llegue: boolean, yaSubidos: number, ahora: Date = new Date()): boolean {
  return llegue && !e.cancelado && !e.esDeInstitucion && estaEnVentanaDeRecuerdos(e, ahora) && recuerdosQueQuedan(yaSubidos) > 0;
}

/** Dónde vive la foto en el bucket: <evento>/<persona>/<nombre>.<jpg|webp>. La base exige esta forma. */
export function rutaDeRecuerdo(eventoId: string, perfilId: string, nombre: string, tipo: 'image/jpeg' | 'image/webp'): string {
  const limpio = nombre.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'foto';
  return `${eventoId}/${perfilId}/${limpio}.${tipo === 'image/webp' ? 'webp' : 'jpg'}`;
}

/** Cada intento de achicar la foto en el teléfono: el lado largo máximo (px) y la calidad JPEG. Primero se baja la calidad, después el tamaño. */
export const INTENTOS_DE_COMPRESION: readonly { lado: number; calidad: number }[] = [
  { lado: 1600, calidad: 0.82 },
  { lado: 1600, calidad: 0.7 },
  { lado: 1280, calidad: 0.7 },
  { lado: 1024, calidad: 0.65 },
  { lado: 800, calidad: 0.6 },
];

/** Las medidas para dibujar la foto con el lado largo en `lado` como mucho (nunca la agranda). */
export function medidasParaRecuerdo(ancho: number, alto: number, lado: number): { ancho: number; alto: number } {
  const escala = Math.min(1, lado / Math.max(ancho, alto));
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) };
}

/**
 * Prueba los intentos en orden y devuelve el primero que pesa 1 MB o menos (o null si ninguno cabe).
 * `codificar` hace el trabajo de verdad (en el teléfono, con un canvas); aquí solo se decide el orden.
 */
export async function comprimirRecuerdo<T extends { size: number }>(codificar: (lado: number, calidad: number) => Promise<T>): Promise<T | null> {
  for (const { lado, calidad } of INTENTOS_DE_COMPRESION) {
    const resultado = await codificar(lado, calidad);
    if (resultado.size <= BYTES_MAXIMOS_RECUERDO) return resultado;
  }
  return null;
}

// ===== "Fuimos 6": compartir lo que fue por WhatsApp =====

/** Solo quien marcó "Ya llegué", si no se cancelaron y no son de una institución (sin menores en lo que sale de DORA). */
export function puedeCompartirLoQueFue(e: { cancelado: boolean; esDeInstitucion: boolean }, llegue: boolean, yaTermino: boolean): boolean {
  return llegue && yaTermino && !e.cancelado && !e.esDeInstitucion;
}

/**
 * "Fuimos 6 a «Café y ajedrez» en Parque Central, el sáb 14 nov. ¿Te animás al próximo?"
 * Solo cuántos llegaron, qué, el lugar del catálogo y el día: nunca nombres ni fotos.
 */
export function textoFuimos(v: { cantidad: number; que: string; lugar: string | null; iniciaEn: Date; url: string }): string {
  const quienes = v.cantidad >= 2 ? `Fuimos ${v.cantidad}` : 'Fui';
  const donde = v.lugar ? ` en ${v.lugar}` : '';
  return `${quienes} a «${v.que.replace(/\s+/g, ' ').trim()}»${donde}, el ${diaDeFecha(v.iniciaEn)}. ¿Te animás al próximo? ${v.url}`;
}

type GanasParaDestino = Pick<EventoParaReglas, 'iniciaEn' | 'cancelado'> & { id: string; comunidadId: string | null; revision: string };
export type DestinoDeFuimos = { tipo: 'ganas'; ruta: string; id: string } | { tipo: 'comunidad'; ruta: string };

/**
 * Adónde lleva el enlace: las próximas ganas de esa comunidad a las que ya voy (así lleva mi "Te invitó");
 * si no hay, la página de la comunidad; si las ganas no tienen comunidad, las mismas ganas.
 */
export function destinoDeFuimos(
  e: { id: string; comunidadId: string | null }, comunidadSlug: string | null, misGanas: GanasParaDestino[], ahora: Date = new Date(),
): DestinoDeFuimos {
  const proxima = misGanas
    .filter((g) => g.id !== e.id && g.comunidadId !== null && g.comunidadId === e.comunidadId && !g.cancelado)
    .filter((g) => estaPublicada(g.revision) && g.iniciaEn.getTime() > ahora.getTime())
    .sort((a, b) => a.iniciaEn.getTime() - b.iniciaEn.getTime())[0];
  if (proxima) return { tipo: 'ganas', ruta: `/eventos/${proxima.id}`, id: proxima.id };
  if (comunidadSlug) return { tipo: 'comunidad', ruta: `/comunidades/${comunidadSlug}` };
  return { tipo: 'ganas', ruta: `/eventos/${e.id}`, id: e.id };
}
