/**
 * PRUEBAS · FOTO DE PERFIL (s50-2): solo una persona 18+ puede tener foto. Correr con: npm test
 */
import { describe, expect, it } from 'vitest';
import { puedeTenerFoto } from './perfiles';

describe('puedeTenerFoto', () => {
  it('una persona adulta sí', () => {
    expect(puedeTenerFoto({ esAdulto: true })).toBe(true);
  });

  it('un estudiante (13 a 17) nunca: sin rostros de menores', () => {
    expect(puedeTenerFoto({ esAdulto: false })).toBe(false);
  });
});
