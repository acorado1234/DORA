import { describe, expect, it } from 'vitest';
import { ESCALONES_TUYOS, hitoDeComunidad, hitoTuyo, ultimoHito } from './hitos';

describe('ultimoHito', () => {
  it('de la comunidad: 9 → null, 10 → 10, 99 → 50, 100 → 100', () => {
    expect(ultimoHito(9)).toBeNull();
    expect(ultimoHito(10)).toBe(10);
    expect(ultimoHito(99)).toBe(50);
    expect(ultimoHito(100)).toBe(100);
  });
  it('arriba del último escalón se queda en el último', () => {
    expect(ultimoHito(1000)).toBe(250);
  });
  it('tuyos: 0 → null, 1 → 1, 4 → 1, 12 → 10', () => {
    expect(ultimoHito(0, ESCALONES_TUYOS)).toBeNull();
    expect(ultimoHito(1, ESCALONES_TUYOS)).toBe(1);
    expect(ultimoHito(4, ESCALONES_TUYOS)).toBe(1);
    expect(ultimoHito(12, ESCALONES_TUYOS)).toBe(10);
  });
});

describe('líneas celebradas', () => {
  it('la comunidad dice el escalón, no el número exacto', () => {
    expect(hitoDeComunidad(9)).toBeNull();
    expect(hitoDeComunidad(27)).toBe('Esta comunidad ya movió 25 personas');
  });
  it('tu perfil: el primer escalón y luego el escalón', () => {
    expect(hitoTuyo(0)).toBeNull();
    expect(hitoTuyo(3)).toBe('Ya saliste en persona con DORA');
    expect(hitoTuyo(7)).toBe('Ya llegaste a 5 encuentros');
  });
  it('nunca compara con otras personas', () => {
    for (const texto of [hitoDeComunidad(300), hitoTuyo(30)]) expect(texto).not.toMatch(/ranking|puesto|más que|top/i);
  });
});
