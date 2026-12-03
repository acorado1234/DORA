import { describe, expect, it } from 'vitest';
import { comunidadesVecinas, type ComunidadParaVecinas } from './comunidades-vecinas';

function comunidad(id: string, cambios: Partial<ComunidadParaVecinas> = {}): ComunidadParaVecinas {
  return { id, nombre: `Comunidad ${id}`, tipo: 'abierta', area: 'Deporte', departamento: 'Guatemala', miembros: 5, ...cambios };
}

describe('comunidadesVecinas', () => {
  it('junta dos abiertas de la misma área y el mismo departamento', () => {
    const pares = comunidadesVecinas([comunidad('a'), comunidad('b')]);
    expect(pares).toHaveLength(1);
    expect(pares[0]).toMatchObject({ area: 'Deporte', departamento: 'Guatemala' });
    expect([pares[0].a.id, pares[0].b.id]).toEqual(['a', 'b']);
  });

  it('no junta áreas o departamentos distintos, ni comunidades sin área o sin departamento', () => {
    expect(comunidadesVecinas([comunidad('a'), comunidad('b', { area: 'Arte' })])).toEqual([]);
    expect(comunidadesVecinas([comunidad('a'), comunidad('b', { departamento: 'Sacatepéquez' })])).toEqual([]);
    expect(comunidadesVecinas([comunidad('a', { area: null }), comunidad('b', { area: null })])).toEqual([]);
    expect(comunidadesVecinas([comunidad('a', { departamento: null }), comunidad('b', { departamento: null })])).toEqual([]);
  });

  it('nunca incluye instituciones', () => {
    expect(comunidadesVecinas([comunidad('a'), comunidad('b', { tipo: 'institucion' })])).toEqual([]);
  });

  it('solo cuenta comunidades de 3 a 12 miembros', () => {
    expect(comunidadesVecinas([comunidad('a', { miembros: 3 }), comunidad('b', { miembros: 12 })])).toHaveLength(1);
    expect(comunidadesVecinas([comunidad('a', { miembros: 2 }), comunidad('b')])).toEqual([]);
    expect(comunidadesVecinas([comunidad('a', { miembros: 13 }), comunidad('b')])).toEqual([]);
  });

  it('no repite el par al revés y con tres parecidas da tres pares', () => {
    const pares = comunidadesVecinas([comunidad('c'), comunidad('a'), comunidad('b')]);
    const claves = pares.map((p) => `${p.a.id}-${p.b.id}`);
    expect(claves).toEqual(['a-b', 'a-c', 'b-c']);
  });

  it('solo devuelve id, nombre, departamento y miembros de cada comunidad', () => {
    const [par] = comunidadesVecinas([comunidad('a'), comunidad('b')]);
    expect(Object.keys(par.a).sort()).toEqual(['departamento', 'id', 'miembros', 'nombre']);
  });
});
