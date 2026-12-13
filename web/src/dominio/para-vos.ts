/**
 * PARA VOS CON GANAS (s50-1, pedido de Adrián a20261211feedganas): las ganas abiertas se mezclan con las
 * publicaciones de las comunidades. Una ganas cada 2 publicaciones; primero la que está más cerca de armarse;
 * nunca dos ganas iguales seguidas. Sin publicaciones, solo ganas; sin ganas, queda como antes.
 * QUE NUNCA SE ACABA (s50-4): con tu zona elegida, las ganas presenciales de otras zonas no se mezclan arriba;
 * van después, como "Ganas de otros lugares", para inspirar: sin caras, sin nombres, sin el lugar exacto, y con
 * "Armalas aquí", que abre "Tengo ganas de…" con el título y la modalidad (el lugar lo elegís vos, de tu zona).
 */
import type { DatosEvento } from './eventos';
import { esDeTuZona } from './zonas';

export const PUBLICACIONES_POR_GANAS = 2;

export type GanasParaMezclar = { id: string; titulo: string; minimo: number; van: number };

export type PiezaParaVos<P, G> = { tipo: 'publicacion'; publicacion: P } | { tipo: 'ganas'; ganas: G };

/** Cuántas personas faltan para que se arme (0 si ya se armó). */
export function faltanParaArmarse(g: Pick<GanasParaMezclar, 'minimo' | 'van'>): number {
  return Math.max(0, g.minimo - g.van);
}

/** "Van 3 · Faltan 2", o "Se armó · Van 6". Sin caras ni nombres: sirve con o sin cuenta. */
export function numerosDeGanas(g: Pick<GanasParaMezclar, 'minimo' | 'van'>): string {
  const faltan = faltanParaArmarse(g);
  return faltan === 0 ? `Se armó · Van ${g.van}` : `Van ${g.van} · Faltan ${faltan}`;
}

/** Las que faltan menos van primero; las que ya se armaron, al final (ya no necesitan a nadie tanto). */
export function ordenarPorCercaDeArmarse<G extends GanasParaMezclar>(ganas: G[]): G[] {
  const clave = (g: G) => { const f = faltanParaArmarse(g); return f === 0 ? Number.POSITIVE_INFINITY : f; };
  return [...ganas].sort((a, b) => clave(a) - clave(b));
}

function mismoTitulo(a: GanasParaMezclar, b: GanasParaMezclar): boolean {
  return a.titulo.trim().toLocaleLowerCase('es') === b.titulo.trim().toLocaleLowerCase('es');
}

/** Reacomoda lo mínimo para que dos ganas con el mismo título no queden una detrás de otra (si se puede). */
export function sinIgualesSeguidas<G extends GanasParaMezclar>(ganas: G[]): G[] {
  const pendientes = [...ganas];
  const resultado: G[] = [];
  while (pendientes.length > 0) {
    const anterior = resultado.at(-1);
    const i = anterior ? pendientes.findIndex((g) => !mismoTitulo(g, anterior)) : 0;
    resultado.push(pendientes.splice(i === -1 ? 0 : i, 1)[0]);
  }
  return resultado;
}

/** La lista de Para vos: 2 publicaciones, 1 ganas, 2 publicaciones… y lo que sobre de cualquiera, al final. */
export function mezclarParaVos<P, G extends GanasParaMezclar>(publicaciones: P[], ganas: G[]): PiezaParaVos<P, G>[] {
  const ordenadas = sinIgualesSeguidas(ordenarPorCercaDeArmarse(ganas));
  const piezas: PiezaParaVos<P, G>[] = [];
  let g = 0;
  publicaciones.forEach((publicacion, i) => {
    piezas.push({ tipo: 'publicacion', publicacion });
    if ((i + 1) % PUBLICACIONES_POR_GANAS === 0 && g < ordenadas.length) piezas.push({ tipo: 'ganas', ganas: ordenadas[g++] });
  });
  return [...piezas, ...ordenadas.slice(g).map((ganas) => ({ tipo: 'ganas' as const, ganas }))];
}

/** Cuántas "Ganas de otros lugares" van al final de Para vos: unas pocas para inspirar, no otra lista entera. */
export const GANAS_DE_OTROS_LUGARES = 6;

export type GanasConZona = GanasParaMezclar & { virtual: boolean; zonaDelLugar: string | null };

/** De otro lugar = presencial, en un lugar con zona conocida y distinta de la tuya. Sin tu zona, nada es de otro lugar. */
export function esDeOtroLugar(g: Pick<GanasConZona, 'virtual' | 'zonaDelLugar'>, miZona: string | null): boolean {
  return !!miZona && !g.virtual && !!g.zonaDelLugar && !esDeTuZona(g.zonaDelLugar, miZona);
}

/**
 * Parte las ganas en las de arriba (tu zona, en línea o sin zona) y las de inspiración (otras zonas), que entran
 * después de todo lo cercano: las más cerca de armarse primero, sin títulos repetidos (ni con las de arriba) y pocas.
 */
export function inspiracionDespuesDeCerca<G extends GanasConZona>(ganas: G[], miZona: string | null): { cerca: G[]; deOtrosLugares: G[] } {
  const cerca = ganas.filter((g) => !esDeOtroLugar(g, miZona));
  const vistos = new Set(cerca.map((g) => g.titulo.trim().toLocaleLowerCase('es')));
  const deOtrosLugares = ordenarPorCercaDeArmarse(ganas.filter((g) => esDeOtroLugar(g, miZona))).filter((g) => {
    const clave = g.titulo.trim().toLocaleLowerCase('es');
    if (vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });
  return { cerca, deOtrosLugares: deOtrosLugares.slice(0, GANAS_DE_OTROS_LUGARES) };
}

/** "Armalas aquí": solo qué y cómo. Ni lugar, ni fecha, ni descripción (ahí puede haber nombres): eso lo pone quien arma. */
export function prellenadoDeGanas(g: { titulo: string; modalidad: string; duracionMin: number }): Partial<DatosEvento> {
  return { titulo: g.titulo, modalidad: g.modalidad, duracionMin: String(g.duracionMin) };
}
