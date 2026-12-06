import { describe, expect, it } from 'vitest';
import { AREAS, colorDeInteres, LUZ_SIN_INTERES } from './catalogos';

describe('colorDeInteres (la luz de la tarjeta encendida)', () => {
  it('un interés conocido da su color del catálogo', () => {
    const deporte = AREAS.find((a) => a.id === 'deporte')!;
    expect(colorDeInteres('deporte')).toBe(deporte.color);
    for (const a of AREAS) expect(colorDeInteres(a.id)).toBe(a.color);
  });

  it('sin interés o con uno desconocido da el neutro de tokens.css', () => {
    expect(colorDeInteres(null)).toBe(LUZ_SIN_INTERES);
    expect(colorDeInteres(undefined)).toBe(LUZ_SIN_INTERES);
    expect(colorDeInteres('')).toBe(LUZ_SIN_INTERES);
    expect(colorDeInteres('ajedrez-marciano')).toBe(LUZ_SIN_INTERES);
    expect(LUZ_SIN_INTERES).toBe('var(--luz-neutra)');
  });
});
