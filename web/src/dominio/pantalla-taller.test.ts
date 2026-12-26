import { describe, expect, it } from 'vitest';
import { textoDelContador } from './pantalla-taller';

describe('textoDelContador', () => {
  it('sin número (menos de 5, la base lo esconde) invita a escanear', () => {
    expect(textoDelContador(null)).toBe('Escaneá el QR');
  });

  it('con 5 o más dice cuántos entraron', () => {
    expect(textoDelContador(5)).toBe('Ya entraron 5');
    expect(textoDelContador(32)).toBe('Ya entraron 32');
  });

  it('un valor raro nunca muestra un número roto', () => {
    expect(textoDelContador(0)).toBe('Escaneá el QR');
    expect(textoDelContador(-2)).toBe('Escaneá el QR');
    expect(textoDelContador(2.5)).toBe('Escaneá el QR');
  });

  it('con 1, en singular', () => {
    expect(textoDelContador(1)).toBe('Ya entró 1');
  });
});
