import { describe, expect, it } from 'vitest';
import { fallo } from './fallo';

describe('fallo', () => {
  it('cuenta el error de la base siempre de la misma forma', () => {
    expect(() => fallo('leer el muro', { message: 'sin conexión' })).toThrow('No se pudo leer el muro: sin conexión');
  });
});
