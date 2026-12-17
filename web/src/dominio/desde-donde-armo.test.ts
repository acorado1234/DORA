/** Pruebas de lo que viaja hasta el formulario de unas ganas nuevas (dominio/desde-donde-armo.ts). */
import { describe, expect, it } from 'vitest';
import { leerLoQueViaja, rutaParaArmarEn, rutaParaElegirComunidad } from './desde-donde-armo';

const MESA = '11111111-1111-4111-8111-111111111111';
const GANAS = '22222222-2222-4222-8222-222222222222';

describe('desde dónde armo', () => {
  it('la idea, la mesa y las ganas de otro lugar llegan al formulario', () => {
    expect(rutaParaArmarEn('ajedrez-gt', leerLoQueViaja({ idea: 'ajedrez' }))).toBe('/comunidades/ajedrez-gt/eventos/nuevo?idea=ajedrez');
    expect(rutaParaArmarEn('ajedrez-gt', leerLoQueViaja({ hueco: MESA }))).toBe(`/comunidades/ajedrez-gt/eventos/nuevo?hueco=${MESA}`);
    expect(rutaParaArmarEn('ajedrez-gt', leerLoQueViaja({ inspirada: GANAS }))).toBe(`/comunidades/ajedrez-gt/eventos/nuevo?inspirada=${GANAS}`);
  });

  it('viaja una sola cosa: la mesa, después las ganas de otro lugar, después la idea', () => {
    const todo = leerLoQueViaja({ idea: 'ajedrez', hueco: MESA, inspirada: GANAS });
    expect(rutaParaElegirComunidad(todo)).toBe(`/ganas/nueva?hueco=${MESA}`);
    expect(rutaParaElegirComunidad({ ...todo, hueco: null })).toBe(`/ganas/nueva?inspirada=${GANAS}`);
    expect(rutaParaElegirComunidad({ idea: null, hueco: null, inspirada: null })).toBe('/ganas/nueva');
  });

  it('lo que no se entiende no viaja', () => {
    const nada = { idea: null, hueco: null, inspirada: null };
    expect(leerLoQueViaja({ idea: 'https://otro.sitio', hueco: '../admin', inspirada: ['a', 'b'] })).toEqual(nada);
    expect(leerLoQueViaja({})).toEqual(nada);
  });
});
