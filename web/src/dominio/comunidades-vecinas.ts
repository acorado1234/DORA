/**
 * COMUNIDADES VECINAS (reglas): pares de comunidades abiertas que se parecen (misma área y mismo
 * departamento) y son chiquitas (de 3 a 12 miembros), para que el equipo de DORA vea cuáles
 * podrían armar algo juntas. Nunca entran instituciones ni datos de personas: solo la comunidad.
 * Función pura: no sabe de pantallas ni de base de datos.
 */
import type { TipoComunidad } from './comunidades';

export const MIEMBROS_MIN_VECINA = 3;
export const MIEMBROS_MAX_VECINA = 12;

export type ComunidadParaVecinas = {
  id: string;
  nombre: string;
  tipo: TipoComunidad;
  area: string | null;
  departamento: string | null;
  miembros: number;
};

/** Lo único que sale de cada comunidad del par: nada de quién está adentro. */
export type Vecina = { id: string; nombre: string; departamento: string; miembros: number };
export type ParDeVecinas = { area: string; departamento: string; a: Vecina; b: Vecina };

type Candidata = ComunidadParaVecinas & { area: string; departamento: string };

function puedeSerVecina(c: ComunidadParaVecinas): c is Candidata {
  return c.tipo === 'abierta'
    && Boolean(c.area) && Boolean(c.departamento)
    && c.miembros >= MIEMBROS_MIN_VECINA && c.miembros <= MIEMBROS_MAX_VECINA;
}

function aVecina(c: Candidata): Vecina {
  return { id: c.id, nombre: c.nombre, departamento: c.departamento, miembros: c.miembros };
}

function porNombre(x: { nombre: string }, y: { nombre: string }): number {
  return x.nombre.localeCompare(y.nombre, 'es');
}

/** Cada par sale una sola vez (A-B, nunca también B-A), ordenado por área y por nombre. */
export function comunidadesVecinas(comunidades: ComunidadParaVecinas[]): ParDeVecinas[] {
  const candidatas = comunidades.filter(puedeSerVecina).sort(porNombre);
  const pares: ParDeVecinas[] = [];
  candidatas.forEach((a, i) => {
    for (const b of candidatas.slice(i + 1)) {
      if (a.id !== b.id && a.area === b.area && a.departamento === b.departamento) {
        pares.push({ area: a.area, departamento: a.departamento, a: aVecina(a), b: aVecina(b) });
      }
    }
  });
  return pares.sort((x, y) => x.area.localeCompare(y.area, 'es') || porNombre(x.a, y.a) || porNombre(x.b, y.b));
}
