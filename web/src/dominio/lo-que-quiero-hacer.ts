/**
 * LO QUE QUIERO HACER (s26-4): las ganas abiertas que una persona tiró, en su perfil.
 * En el tuyo: todas las que todavía no empiezan (también las que esperan revisión), con "Agregar".
 * En el de otra persona: solo las publicadas que todavía aceptan gente, y nunca de una comunidad que no podés ver:
 *   - de una institución, solo si sos miembro (estudiantes: solo dentro de su institución);
 *   - de una comunidad abierta, solo si las dos personas confirmaron 18+;
 *   - sin comunidad conocida (la base no te la deja leer), nada.
 * Se muestran 5 y "Ver más" (?ganas=todas) hasta 30, de la más cercana a la más lejana.
 */
import type { TipoComunidad } from './comunidades';
import { aceptaInscripciones, estaPublicada, type EventoParaReglas } from './eventos';

export const GANAS_EN_EL_PERFIL = 5;
export const MAXIMO_GANAS_EN_EL_PERFIL = 30;

export type GanasDelPerfil = EventoParaReglas & { comunidadId: string | null; revision: string };

export type QuienMira =
  | { esLaMismaPersona: true }
  | {
    esLaMismaPersona: false;
    duenaEsAdulta: boolean;
    miraAdulta: boolean;
    /** Las comunidades de quien mira (para las de institución). */
    misComunidades: Set<string>;
    /** El tipo de cada comunidad que quien mira puede leer. */
    tipoDe: Map<string, TipoComunidad>;
  };

/** ¿Esta persona puede ver estas ganas en el perfil de quien las tiró? */
function seVenDesdeAfuera(g: GanasDelPerfil, quien: Exclude<QuienMira, { esLaMismaPersona: true }>, ahora: Date): boolean {
  if (!estaPublicada(g.revision) || !aceptaInscripciones(g, ahora)) return false;
  const tipo = g.comunidadId ? quien.tipoDe.get(g.comunidadId) : undefined;
  if (tipo === 'institucion') return quien.misComunidades.has(g.comunidadId!);
  if (tipo === 'abierta') return quien.duenaEsAdulta && quien.miraAdulta;
  return false;
}

/** Las ganas que se ven en "Lo que quiero hacer", de la más cercana a la más lejana. */
export function ganasDelPerfil<T extends GanasDelPerfil>(ganas: T[], quien: QuienMira, ahora: Date = new Date()): T[] {
  const visibles = quien.esLaMismaPersona
    ? ganas.filter((g) => !g.cancelado && g.iniciaEn > ahora)
    : ganas.filter((g) => seVenDesdeAfuera(g, quien, ahora));
  return [...visibles].sort((a, b) => a.iniciaEn.getTime() - b.iniciaEn.getTime());
}

/** Cuántas mostrar según el ?ganas= de la dirección: "todas" abre hasta 30; cualquier otra cosa, 5. */
export function cuantasGanasMostrar(pedido: unknown): number {
  return pedido === 'todas' ? MAXIMO_GANAS_EN_EL_PERFIL : GANAS_EN_EL_PERFIL;
}

/** Recorta la lista y dice si quedó algo afuera (para "Ver más"). */
export function tandaDeGanas<T>(ganas: T[], cuantas: number): { ganas: T[]; hayMas: boolean } {
  return { ganas: ganas.slice(0, cuantas), hayMas: ganas.length > cuantas && cuantas < MAXIMO_GANAS_EN_EL_PERFIL };
}

/** El título de la sección: en primera persona en el tuyo, en tercera en el de otra persona. */
export function tituloLoQueQuiere(esLaMismaPersona: boolean): string {
  return esLaMismaPersona ? 'Lo que quiero hacer' : 'Lo que quiere hacer';
}
