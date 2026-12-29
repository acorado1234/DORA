import { describe, expect, it } from 'vitest';
import {
  ESCALONES_TUYOS, hitoDeComunidad, hitoTuyo, puedeCompartirHitoDeComunidad, textoParaCompartirHitoDeComunidad,
  textoParaCompartirHitoTuyo, ultimoHito,
} from './hitos';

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

describe('compartir el hito (s72-2)', () => {
  const url = 'https://dora.gt/comunidades/cafe';
  it('solo quien creó una comunidad abierta ve "Compartir"', () => {
    expect(puedeCompartirHitoDeComunidad({ esQuienLaCreo: true, tipo: 'abierta' })).toBe(true);
    expect(puedeCompartirHitoDeComunidad({ esQuienLaCreo: false, tipo: 'abierta' })).toBe(false);
    expect(puedeCompartirHitoDeComunidad({ esQuienLaCreo: true, tipo: 'institucion' })).toBe(false);
  });
  it('el texto de la comunidad trae el escalón, el nombre, DORA y el enlace al final', () => {
    expect(textoParaCompartirHitoDeComunidad(' Café y charla ', 27, url)).toBe(`«Café y charla» ya movió 25 personas con DORA. Sumate: ${url}`);
    expect(textoParaCompartirHitoDeComunidad('Café', 9, url)).toBeNull();
  });
  it('el texto de tu perfil dice "Mis salidas" y lleva el enlace', () => {
    expect(textoParaCompartirHitoTuyo(3, url)).toBe(`Ya salí en persona con DORA. Mirá Mis salidas: ${url}`);
    expect(textoParaCompartirHitoTuyo(12, url)).toBe(`Ya llegué a 10 encuentros con DORA. Mirá Mis salidas: ${url}`);
    expect(textoParaCompartirHitoTuyo(0, url)).toBeNull();
  });
  it('sin lema ni comparaciones', () => {
    for (const t of [textoParaCompartirHitoDeComunidad('X', 300, url), textoParaCompartirHitoTuyo(30, url)]) {
      expect(t).not.toMatch(/libera tu potencial|ranking|puesto|más que/i);
    }
  });
});
