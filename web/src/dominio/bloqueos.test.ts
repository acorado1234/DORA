import { describe, expect, it } from 'vitest';
import { sinBloqueadas } from './bloqueos';

type Ganas = { id: string; organizador: string };
const deQuien = (g: Ganas) => g.organizador;
const ganas: Ganas[] = [
  { id: 'g1', organizador: 'ana' },
  { id: 'g2', organizador: 'beto' },
  { id: 'g3', organizador: 'carla' },
  { id: 'g4', organizador: 'beto' },
];

describe('sinBloqueadas', () => {
  it('quita todo lo de las personas con bloqueo y deja el orden', () => {
    expect(sinBloqueadas(ganas, ['beto'], deQuien).map((g) => g.id)).toEqual(['g1', 'g3']);
  });

  it('sin bloqueos, la lista queda igual (y es una copia)', () => {
    const resultado = sinBloqueadas(ganas, [], deQuien);
    expect(resultado).toEqual(ganas);
    expect(resultado).not.toBe(ganas);
  });

  it('acepta un Set y nombres que no están en la lista', () => {
    expect(sinBloqueadas(ganas, new Set(['carla', 'dani']), deQuien).map((g) => g.id)).toEqual(['g1', 'g2', 'g4']);
  });

  it('con una lista vacía devuelve vacía', () => {
    expect(sinBloqueadas([], ['ana'], deQuien)).toEqual([]);
  });
});
