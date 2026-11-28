import { describe, expect, it } from 'vitest';
import { estaPorCerrar, TEXTO_SE_QUEDAN_MAS } from './cierre';

const iniciaEn = new Date('2026-12-03T01:00:00Z'); // jueves 2 a las 7 p. m. en Guatemala
const unRato = { iniciaEn, duracionMin: 60 };
const minutos = (m: number) => new Date(iniciaEn.getTime() + m * 60_000);

describe('¿Se quedan más?', () => {
  it('no aparece antes de empezar', () => {
    expect(estaPorCerrar(unRato, minutos(-5))).toBe(false);
  });

  it('no aparece a los 20 min de un encuentro de una hora', () => {
    expect(estaPorCerrar(unRato, minutos(20))).toBe(false);
  });

  it('aparece justo en el borde de 10 min antes del final', () => {
    expect(estaPorCerrar(unRato, minutos(49))).toBe(false);
    expect(estaPorCerrar(unRato, minutos(50))).toBe(true);
  });

  it('aparece a los 55 min y en el final', () => {
    expect(estaPorCerrar(unRato, minutos(55))).toBe(true);
    expect(estaPorCerrar(unRato, minutos(60))).toBe(true);
  });

  it('sigue hasta 1 h después del final y luego se va', () => {
    expect(estaPorCerrar(unRato, minutos(120))).toBe(true);
    expect(estaPorCerrar(unRato, minutos(121))).toBe(false);
  });

  it('respeta la duración: en dos horas, a los 55 min todavía no', () => {
    expect(estaPorCerrar({ iniciaEn, duracionMin: 120 }, minutos(55))).toBe(false);
    expect(estaPorCerrar({ iniciaEn, duracionMin: 120 }, minutos(115))).toBe(true);
  });

  it('el texto no presiona: quien no quiere, se va sin explicar', () => {
    expect(TEXTO_SE_QUEDAN_MAS).toContain('¿Se quedan más?');
    expect(TEXTO_SE_QUEDAN_MAS).toContain('sin explicar');
  });
});
