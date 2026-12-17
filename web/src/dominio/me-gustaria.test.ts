/** PRUEBAS DE "ME GUSTARÍA": desde cuántos se dice el número, qué se muestra y cuánto vale una marca. */
import { describe, expect, it } from 'vitest';
import { conteosDelCatalogo, listaParaJuntar, sigueVigente, textoDeCuantos } from './me-gustaria';

const AJEDREZ = { titulo: 'Jugar ajedrez en un café' };

describe('me gustaría', () => {
  it('está lista desde 3 personas', () => {
    expect([0, 2, 3, 12].map(listaParaJuntar)).toEqual([false, false, true, true]);
  });

  it('con menos de 3 no dice cuántos', () => {
    for (const cuantos of [0, 1, 2]) {
      expect(textoDeCuantos(AJEDREZ, 'Zona 10', cuantos, false)).toBe('Sé de los primeros');
      expect(textoDeCuantos(AJEDREZ, 'Zona 10', cuantos, true)).toBe('Sos de los primeros');
    }
  });

  it('con 3 o más dice cuántos, qué y en qué zona; "Somos" solo si la marcaste', () => {
    expect(textoDeCuantos(AJEDREZ, 'Zona 10', 4, true)).toBe('Somos 4 con ganas de jugar ajedrez en un café en Zona 10');
    expect(textoDeCuantos(AJEDREZ, 'Mixco', 3, false)).toBe('Hay 3 personas con ganas de jugar ajedrez en un café en Mixco');
  });

  it('muestra solo ideas del catálogo, y nunca con menos de 3', () => {
    const conteos = [{ idea: 'ajedrez', cuantos: 5 }, { idea: 'algo-inventado', cuantos: 9 }, { idea: 'caminata', cuantos: 2 }];
    expect(conteosDelCatalogo(conteos).map((c) => [c.idea.id, c.cuantos])).toEqual([['ajedrez', 5]]);
  });

  it('una marca vale 30 días', () => {
    const ahora = new Date('2026-12-31T12:00:00Z');
    expect(sigueVigente('2026-12-02T12:00:00Z', ahora)).toBe(true);
    expect(sigueVigente('2026-12-01T12:00:00Z', ahora)).toBe(false);
  });
});
