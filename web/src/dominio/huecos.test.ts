import { describe, expect, it } from 'vitest';
import { CUPO_HUECO_MAX, NOTA_HUECO_DE_SIEMPRE, huecoValido, notaDelHueco, problemaDelHueco, type HuecoParaRevisar } from './huecos';
import { MINIMO_DESCONOCIDOS } from './minimos';

const ahora = new Date('2026-11-28T18:00:00Z');

function hueco(cambios: Partial<HuecoParaRevisar> = {}): HuecoParaRevisar {
  return { estadoLugar: 'aprobado', iniciaEn: new Date('2026-12-03T00:00:00Z'), cupo: 6, nota: '', ...cambios };
}

describe('Hay mesa: huecoValido', () => {
  it('acepta un hueco futuro, en lugar aprobado y con cupo para el mínimo', () => {
    expect(huecoValido(hueco(), ahora)).toBe(true);
    expect(problemaDelHueco(hueco(), ahora)).toBeNull();
  });

  it('no acepta lugares en revisión ni rechazados (regla de fuego 2)', () => {
    expect(huecoValido(hueco({ estadoLugar: 'en_revision' }), ahora)).toBe(false);
    expect(huecoValido(hueco({ estadoLugar: 'rechazado' }), ahora)).toBe(false);
    expect(problemaDelHueco(hueco({ estadoLugar: 'en_revision' }), ahora)).toContain('catálogo');
  });

  it('no acepta huecos que ya pasaron, ni justo ahora, ni fechas rotas', () => {
    expect(huecoValido(hueco({ iniciaEn: new Date('2026-11-27T18:00:00Z') }), ahora)).toBe(false);
    expect(huecoValido(hueco({ iniciaEn: ahora }), ahora)).toBe(false);
    expect(huecoValido(hueco({ iniciaEn: new Date('no es fecha') }), ahora)).toBe(false);
  });

  it('el cupo va del mínimo entre desconocidos a 20, en números enteros', () => {
    expect(huecoValido(hueco({ cupo: MINIMO_DESCONOCIDOS }), ahora)).toBe(true);
    expect(huecoValido(hueco({ cupo: CUPO_HUECO_MAX }), ahora)).toBe(true);
    expect(huecoValido(hueco({ cupo: MINIMO_DESCONOCIDOS - 1 }), ahora)).toBe(false);
    expect(huecoValido(hueco({ cupo: CUPO_HUECO_MAX + 1 }), ahora)).toBe(false);
    expect(huecoValido(hueco({ cupo: 5.5 }), ahora)).toBe(false);
    expect(problemaDelHueco(hueco({ cupo: 3 }), ahora)).toBe('El cupo va de 5 a 20 personas.');
  });

  it('la nota es corta', () => {
    expect(huecoValido(hueco({ nota: 'x'.repeat(80) }), ahora)).toBe(true);
    expect(huecoValido(hueco({ nota: 'x'.repeat(81) }), ahora)).toBe(false);
  });
});

describe('Hay mesa: notaDelHueco', () => {
  it('usa la nota de siempre si viene vacía y limpia espacios', () => {
    expect(notaDelHueco('')).toBe(NOTA_HUECO_DE_SIEMPRE);
    expect(notaDelHueco(null)).toBe(NOTA_HUECO_DE_SIEMPRE);
    expect(notaDelHueco('  Mesa del fondo  ')).toBe('Mesa del fondo');
  });
});
