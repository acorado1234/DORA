import { describe, expect, it } from 'vitest';
import { collageDeCaras, faltanParaArmarse, mezclarParaVos, numerosDeGanas, ordenarPorCercaDeArmarse, sinIgualesSeguidas } from './para-vos';

const ganas = (id: string, titulo: string, minimo: number, van: number) => ({ id, titulo, minimo, van });
const tipos = (piezas: { tipo: string }[]) => piezas.map((p) => (p.tipo === 'ganas' ? 'G' : 'P')).join('');

describe('Para vos con ganas (s50-1)', () => {
  it('faltan nunca es negativo', () => {
    expect(faltanParaArmarse({ minimo: 5, van: 3 })).toBe(2);
    expect(faltanParaArmarse({ minimo: 5, van: 7 })).toBe(0);
  });

  it('los números se dicen sin caras: van y faltan, o se armó', () => {
    expect(numerosDeGanas({ minimo: 5, van: 3 })).toBe('Van 3 · Faltan 2');
    expect(numerosDeGanas({ minimo: 5, van: 6 })).toBe('Se armó · Van 6');
  });

  it('primero la más cerca de armarse; las ya armadas al final', () => {
    const orden = ordenarPorCercaDeArmarse([ganas('a', 'A', 5, 1), ganas('b', 'B', 5, 5), ganas('c', 'C', 5, 4)]);
    expect(orden.map((g) => g.id)).toEqual(['c', 'a', 'b']);
  });

  it('una ganas cada 2 publicaciones y lo que sobra al final', () => {
    const piezas = mezclarParaVos(['p1', 'p2', 'p3', 'p4', 'p5'], [ganas('a', 'A', 5, 1), ganas('b', 'B', 5, 2), ganas('c', 'C', 5, 3)]);
    expect(tipos(piezas)).toBe('PPGPPGPG');
  });

  it('sin ganas queda como antes; sin publicaciones, solo ganas', () => {
    expect(tipos(mezclarParaVos(['p1', 'p2', 'p3'], []))).toBe('PPP');
    expect(tipos(mezclarParaVos([], [ganas('a', 'A', 5, 1), ganas('b', 'B', 5, 2)]))).toBe('GG');
    expect(mezclarParaVos([], [])).toEqual([]);
  });

  it('nunca dos ganas iguales seguidas, si hay con qué separarlas', () => {
    const orden = sinIgualesSeguidas([ganas('a', 'Ajedrez', 5, 4), ganas('b', 'ajedrez ', 5, 4), ganas('c', 'Correr', 5, 1)]);
    expect(orden.map((g) => g.id)).toEqual(['a', 'c', 'b']);
    const soloIguales = sinIgualesSeguidas([ganas('a', 'Ajedrez', 5, 4), ganas('b', 'Ajedrez', 5, 3)]);
    expect(soloIguales.map((g) => g.id)).toEqual(['a', 'b']);
  });
});

describe('Collage de caras en la tarjeta de ganas (s50-3)', () => {
  it('muestra hasta 5 caras y cuenta las demás', () => {
    expect(collageDeCaras(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 9)).toEqual({ caras: ['a', 'b', 'c', 'd', 'e'], mas: 4 });
  });

  it('sin caras visibles (sin cuenta, o la base no las deja ver) no inventa un "+N"', () => {
    expect(collageDeCaras([], 6)).toEqual({ caras: [], mas: 0 });
  });

  it('con menos caras que el tope, el resto lo cuenta "van"', () => {
    expect(collageDeCaras(['a', 'b'], 2)).toEqual({ caras: ['a', 'b'], mas: 0 });
    expect(collageDeCaras(['a', 'b'], 3)).toEqual({ caras: ['a', 'b'], mas: 1 });
  });
});
