import { describe, expect, it } from 'vitest';
import { textoDeAviso } from './avisos';
import { DIAS_DE_SILENCIO, estaCallada, puedeAvisarSeguimos, textoSeguimos } from './seguimos';

const AHORA = new Date('2027-01-04T18:00:00Z');
const haceDias = (d: number) => new Date(AHORA.getTime() - d * 86_400_000);
const comunidad = (dias: number, cambios: Partial<{ ganasAbiertas: number; encuentrosHechos: number }> = {}) =>
  ({ ultimaArmadaEn: haceDias(dias), ganasAbiertas: 0, encuentrosHechos: 3, ...cambios });

describe('¿seguimos? · comunidad callada', () => {
  it('con 13 días no está callada; con 14 sí', () => {
    expect(estaCallada(comunidad(13), AHORA)).toBe(false);
    expect(estaCallada(comunidad(DIAS_DE_SILENCIO), AHORA)).toBe(true);
  });
  it('con ganas abiertas no está callada', () => {
    expect(estaCallada(comunidad(20, { ganasAbiertas: 1 }), AHORA)).toBe(false);
  });
  it('con 1 encuentro hecho no se avisa; con 2 sí', () => {
    expect(estaCallada(comunidad(20, { encuentrosHechos: 1 }), AHORA)).toBe(false);
    expect(estaCallada(comunidad(20, { encuentrosHechos: 2 }), AHORA)).toBe(true);
  });
  it('si nunca se armó nada, no está callada', () => {
    expect(estaCallada({ ultimaArmadaEn: null, ganasAbiertas: 0, encuentrosHechos: 0 }, AHORA)).toBe(false);
  });
});

describe('¿seguimos? · un aviso por semana', () => {
  it('el primero sale; un segundo en la misma semana no; a los 7 días sí', () => {
    expect(puedeAvisarSeguimos(null, AHORA)).toBe(true);
    expect(puedeAvisarSeguimos(haceDias(3), AHORA)).toBe(false);
    expect(puedeAvisarSeguimos(haceDias(7), AHORA)).toBe(true);
  });
});

describe('¿seguimos? · texto', () => {
  it('ofrece el mismo día de la semana del último encuentro, sin reproche', () => {
    expect(textoSeguimos('Ajedrez Z10', 6, new Date('2026-12-19T22:00:00Z'))).toBe('En Ajedrez Z10 fueron 6 la última vez. ¿Armamos el sábado?');
    expect(textoSeguimos('Ajedrez Z10', 1, new Date('2026-12-19T22:00:00Z'))).toBe('En Ajedrez Z10 ya se armó antes. ¿Armamos el sábado?');
  });
  it('la campana lo dice como oferta', () => {
    expect(textoDeAviso('comunidad_callada', 'Ajedrez en el parque')).toBe('¿Armamos otra vez Ajedrez en el parque?');
  });
});
