import { describe, expect, it } from 'vitest';
import {
  COSTOS,
  costoParaCalendario,
  errorDelCosto,
  esCostoValido,
  FALTA_COSTO,
  opcionesDeCosto,
  PREGUNTA_COSTO,
  textoDelCosto,
} from './costo';

describe('¿Cuánto gasto?: la línea que se ve', () => {
  it('cada una de las 3 opciones tiene su texto', () => {
    expect(textoDelCosto('gratis')).toBe('Gratis');
    expect(textoDelCosto('poco')).toBe('Poco · hasta Q50');
    expect(textoDelCosto('medio')).toBe('Medio · Q50 a Q150');
  });

  it('ganas viejas sin costo o un valor raro: no hay línea', () => {
    expect(textoDelCosto(null)).toBeNull();
    expect(textoDelCosto(undefined)).toBeNull();
    expect(textoDelCosto('caro')).toBeNull();
    expect(textoDelCosto('')).toBeNull();
  });
});

describe('¿Cuánto gasto?: al armar unas ganas', () => {
  it('son 3 chips en orden y no se asume Gratis', () => {
    expect(opcionesDeCosto().map((o) => o.valor)).toEqual(['gratis', 'poco', 'medio']);
    expect(errorDelCosto(undefined)).toBe(FALTA_COSTO);
    expect(errorDelCosto('')).toBe(FALTA_COSTO);
  });

  it('solo las 3 opciones valen', () => {
    for (const c of COSTOS) expect(errorDelCosto(c)).toBeNull();
    expect(esCostoValido('alto')).toBe(false);
    expect(esCostoValido(50)).toBe(false);
  });

  it('nunca dice "seña" (la seña es para reconocerse, no dinero)', () => {
    const textos = [PREGUNTA_COSTO, FALTA_COSTO, ...opcionesDeCosto().map((o) => o.texto)];
    for (const t of textos) expect(t.toLowerCase()).not.toContain('seña');
  });
});

describe('¿Cuánto gasto?: en el calendario', () => {
  it('va en la descripción solo si hay costo', () => {
    expect(costoParaCalendario('poco')).toBe('Cuánto gastás aprox.: Poco · hasta Q50');
    expect(costoParaCalendario(null)).toBeNull();
  });
});
