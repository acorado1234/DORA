import { describe, expect, it } from 'vitest';
import { AREAS, colorDeComunidad, colorDeInteres, COLORES_COMUNIDAD, LUZ_SIN_INTERES, nombreDeColor } from './catalogos';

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

describe('nombreDeColor (los colores de una comunidad dicen su nombre, no su código)', () => {
  it('los 8 colores siguen siendo los mismos, en el mismo orden, cada uno con su nombre', () => {
    expect(COLORES_COMUNIDAD.map((c) => [c, nombreDeColor(c)])).toEqual([
      ['#36C7AE', 'Turquesa'], ['#5FD4F0', 'Celeste'], ['#C7A6F2', 'Lila'], ['#F28FB0', 'Rosado'],
      ['#F2C14E', 'Amarillo'], ['#FFB36B', 'Naranja'], ['#7ED69B', 'Verde'], ['#9DB8E8', 'Azul claro'],
    ]);
  });

  it('ningún nombre se repite ni lleva el código', () => {
    const nombres = COLORES_COMUNIDAD.map(nombreDeColor);
    expect(new Set(nombres).size).toBe(8);
    for (const nombre of nombres) expect(nombre).not.toContain('#');
  });
});

describe('colorDeComunidad (el mismo color en todas las pantallas, también al editar)', () => {
  it('con color guardado, ese', () => {
    for (const color of COLORES_COMUNIDAD) expect(colorDeComunidad({ color })).toBe(color);
  });

  it('sin color guardado, Azul claro: uno que se puede elegir, para que editar otra cosa no se lo cambie', () => {
    const color = COLORES_COMUNIDAD.find((c) => c === colorDeComunidad({ color: null }));
    expect(color && nombreDeColor(color)).toBe('Azul claro');
  });
});
