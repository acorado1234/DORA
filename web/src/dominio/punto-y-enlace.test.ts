/** PRUEBA · a quién le toca ver el punto de encuentro y el enlace de un virtual. */
import { describe, expect, it } from 'vitest';
import { leTocaElEnlace, leTocaElPunto } from './punto-y-enlace';

const NADIE = { voy: false, organizo: false, soyAdmin: false };
const presencial = { modalidad: 'presencial' as const, cancelado: false };
const virtual = { modalidad: 'virtual' as const, cancelado: false, minimo: 5, inscritos: 5 };

describe('el punto de encuentro', () => {
  it('es para quien va, quien organiza y el equipo de DORA', () => {
    expect(leTocaElPunto(presencial, { ...NADIE, voy: true })).toBe(true);
    expect(leTocaElPunto(presencial, { ...NADIE, organizo: true })).toBe(true);
    expect(leTocaElPunto(presencial, { ...NADIE, soyAdmin: true })).toBe(true);
    expect(leTocaElPunto(presencial, NADIE)).toBe(false);
  });

  it('en un virtual o en ganas canceladas no hay punto que esperar', () => {
    expect(leTocaElPunto({ ...presencial, modalidad: 'virtual' }, { ...NADIE, voy: true })).toBe(false);
    expect(leTocaElPunto({ ...presencial, cancelado: true }, { ...NADIE, organizo: true })).toBe(false);
  });
});

describe('el enlace de un virtual', () => {
  it('quien va lo ve cuando ya se armó, no antes', () => {
    expect(leTocaElEnlace(virtual, { ...NADIE, voy: true })).toBe(true);
    expect(leTocaElEnlace({ ...virtual, inscritos: 4 }, { ...NADIE, voy: true })).toBe(false);
  });

  it('quien organiza lo ve siempre; quien no va, nunca', () => {
    expect(leTocaElEnlace({ ...virtual, inscritos: 1 }, { ...NADIE, organizo: true })).toBe(true);
    expect(leTocaElEnlace(virtual, NADIE)).toBe(false);
    expect(leTocaElEnlace(virtual, { ...NADIE, soyAdmin: true })).toBe(false);
  });

  it('en persona o en ganas canceladas no hay enlace que esperar', () => {
    expect(leTocaElEnlace({ ...virtual, modalidad: 'presencial' }, { ...NADIE, organizo: true })).toBe(false);
    expect(leTocaElEnlace({ ...virtual, cancelado: true }, { ...NADIE, organizo: true })).toBe(false);
  });
});
