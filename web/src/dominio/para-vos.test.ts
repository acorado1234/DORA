import { describe, expect, it } from 'vitest';
import { esDeOtroLugar, faltanParaArmarse, GANAS_DE_OTROS_LUGARES, inspiracionDespuesDeCerca, mezclarParaVos, prellenadoDeGanas, numerosDeGanas, ordenarPorCercaDeArmarse, sinIgualesSeguidas } from './para-vos';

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

describe('Para vos que nunca se acaba (s50-4)', () => {
  const g = (id: string, zonaDelLugar: string | null, extra: Partial<{ titulo: string; van: number; virtual: boolean }> = {}) =>
    ({ id, titulo: extra.titulo ?? `Ganas ${id}`, minimo: 5, van: extra.van ?? 1, virtual: extra.virtual ?? false, zonaDelLugar });

  it('sin tu zona, nada es de otro lugar: todo queda arriba como antes', () => {
    const r = inspiracionDespuesDeCerca([g('a', 'Zona 10'), g('b', 'Zona 1')], null);
    expect(r.cerca.map((x) => x.id)).toEqual(['a', 'b']);
    expect(r.deOtrosLugares).toEqual([]);
  });

  it('las presenciales de otra zona bajan a inspiración; en línea y sin zona se quedan arriba', () => {
    expect(esDeOtroLugar(g('a', 'Zona 10'), 'Zona 1')).toBe(true);
    expect(esDeOtroLugar(g('b', 'Zona 1'), 'Zona 1')).toBe(false);
    expect(esDeOtroLugar(g('c', 'Zona 10', { virtual: true }), 'Zona 1')).toBe(false);
    expect(esDeOtroLugar(g('d', null), 'Zona 1')).toBe(false);
  });

  it('una zona sin ganas cerca igual tiene qué ver: las de otros lugares, las más cerca de armarse primero', () => {
    const r = inspiracionDespuesDeCerca([g('a', 'Zona 10', { van: 1 }), g('b', 'Zona 4', { van: 4 })], 'Zona 1');
    expect(r.cerca).toEqual([]);
    expect(r.deOtrosLugares.map((x) => x.id)).toEqual(['b', 'a']);
  });

  it('sin títulos repetidos (tampoco los que ya salen arriba) y solo unas pocas', () => {
    const muchas = Array.from({ length: 10 }, (_, i) => g(`o${i}`, 'Zona 10'));
    const r = inspiracionDespuesDeCerca([g('c', 'Zona 1', { titulo: 'Fútbol' }), g('x', 'Zona 10', { titulo: ' fútbol ' }), g('y', 'Zona 4', { titulo: 'Ganas o1' }), ...muchas], 'Zona 1');
    const titulos = r.deOtrosLugares.map((x) => x.titulo.trim().toLowerCase());
    expect(titulos).not.toContain('fútbol');
    expect(new Set(titulos).size).toBe(titulos.length);
    expect(r.deOtrosLugares).toHaveLength(GANAS_DE_OTROS_LUGARES);
  });

  it('"Armalas aquí" lleva qué y cómo, nunca lugar, fecha ni descripción', () => {
    const p = prellenadoDeGanas({ titulo: 'Caminata', modalidad: 'presencial', duracionMin: 90 });
    expect(p).toEqual({ titulo: 'Caminata', modalidad: 'presencial', duracionMin: '90' });
    expect(p).not.toHaveProperty('lugarId');
    expect(p).not.toHaveProperty('fecha');
    expect(p).not.toHaveProperty('descripcion');
  });
});
