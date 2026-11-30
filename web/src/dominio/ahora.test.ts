import { describe, expect, it } from 'vitest';
import { encuentroDeAhora, momentoDelEncuentro, textoYaVan } from './ahora';

// Sábado 28 nov 2026, 10:00 a. m. en Guatemala (UTC-6).
const DIEZ = new Date('2026-11-28T16:00:00Z');
const min = (m: number) => new Date(DIEZ.getTime() + m * 60_000);
const encuentro = (iniciaEn: Date, extra: Partial<{ modalidad: string; cancelado: boolean; id: string }> = {}) =>
  ({ iniciaEn, modalidad: 'presencial', cancelado: false, id: 'a', ...extra });

describe('momentoDelEncuentro', () => {
  it('2 h antes exacto ya es "antes"; 2 h 1 min antes todavía no', () => {
    expect(momentoDelEncuentro(min(-120), encuentro(DIEZ))).toBe('antes');
    expect(momentoDelEncuentro(min(-121), encuentro(DIEZ))).toBeNull();
  });
  it('a los 30 min antes abre la ventana de "Ya llegué"', () => {
    expect(momentoDelEncuentro(min(-31), encuentro(DIEZ))).toBe('antes');
    expect(momentoDelEncuentro(min(-30), encuentro(DIEZ))).toBe('en la ventana');
  });
  it('la ventana cierra 1 h después de la hora', () => {
    expect(momentoDelEncuentro(min(60), encuentro(DIEZ))).toBe('en la ventana');
    expect(momentoDelEncuentro(min(61), encuentro(DIEZ))).toBeNull();
  });
  it('virtual o cancelado nunca va en "Ahora"', () => {
    expect(momentoDelEncuentro(DIEZ, encuentro(DIEZ, { modalidad: 'virtual' }))).toBeNull();
    expect(momentoDelEncuentro(DIEZ, encuentro(DIEZ, { cancelado: true }))).toBeNull();
  });
});

describe('encuentroDeAhora', () => {
  it('con dos el mismo día, el más cercano a la hora', () => {
    const manana = encuentro(min(20), { id: 'cerca' });
    const tarde = encuentro(min(100), { id: 'lejos' });
    expect(encuentroDeAhora([tarde, manana], DIEZ)).toEqual({ encuentro: manana, momento: 'en la ventana' });
  });
  it('sin ninguno en su momento, nada', () => {
    expect(encuentroDeAhora([encuentro(min(300))], DIEZ)).toBeNull();
    expect(encuentroDeAhora([], DIEZ)).toBeNull();
  });
});

describe('textoYaVan', () => {
  it('con y sin tope', () => {
    expect(textoYaVan(5, 8)).toBe('Ya van 5 de 8');
    expect(textoYaVan(5, null)).toBe('Ya van 5');
  });
});
