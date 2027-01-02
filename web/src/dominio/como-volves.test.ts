import { describe, expect, it } from 'vitest';
import { FORMAS_DE_VOLVER, llevaAvisoDeConfianza, mostrarComoVolves } from './como-volves';

const iniciaEn = new Date('2027-01-09T01:00:00Z'); // viernes 8 a las 7 p. m. en Guatemala
const encuentro = { iniciaEn, duracionMin: 60, modalidad: 'presencial', cancelado: false };
const minutos = (m: number) => new Date(iniciaEn.getTime() + m * 60_000);

describe('Cómo volvés', () => {
  it('no aparece antes de los 30 min del fin', () => {
    expect(mostrarComoVolves(encuentro, minutos(29), true)).toBe(false);
  });

  it('aparece desde 30 min antes del fin para quien ya llegó', () => {
    expect(mostrarComoVolves(encuentro, minutos(30), true)).toBe(true);
    expect(mostrarComoVolves(encuentro, minutos(60), true)).toBe(true);
    expect(mostrarComoVolves(encuentro, minutos(89), true)).toBe(true);
  });

  it('se va cuando empieza "¿Ya estás en casa?" (30 min después del fin)', () => {
    expect(mostrarComoVolves(encuentro, minutos(90), true)).toBe(false);
    expect(mostrarComoVolves(encuentro, minutos(120), true)).toBe(false);
  });

  it('nunca a quien no tiene "Ya llegué"', () => {
    expect(mostrarComoVolves(encuentro, minutos(50), false)).toBe(false);
  });

  it('nunca en virtual ni si se canceló', () => {
    expect(mostrarComoVolves({ ...encuentro, modalidad: 'virtual' }, minutos(50), true)).toBe(false);
    expect(mostrarComoVolves({ ...encuentro, cancelado: true }, minutos(50), true)).toBe(false);
  });

  it('tiene 3 toques, cada uno con un consejo de una frase y sin "peligro"', () => {
    expect(FORMAS_DE_VOLVER.map((f) => f.etiqueta)).toEqual(['Mi carro', 'Me recogen', 'Uber o taxi']);
    for (const { consejo } of FORMAS_DE_VOLVER) {
      expect(consejo.match(/\./g)).toHaveLength(1);
      expect(consejo.toLowerCase()).not.toContain('peligro');
      expect(consejo).not.toMatch(/^No\b/);
    }
  });

  it('solo "Uber o taxi" lleva "Avisar a alguien de confianza"', () => {
    expect(FORMAS_DE_VOLVER.filter((f) => llevaAvisoDeConfianza(f.forma)).map((f) => f.etiqueta)).toEqual(['Uber o taxi']);
  });
});
