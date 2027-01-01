/** PRUEBA · EL CIELO DE GUATEMALA (pantalla, s18-2b): sin estrellas nunca queda vacío; con estrellas, solo departamentos y por nombre. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CieloDeGuatemala } from './CieloDeGuatemala';

const dibujar = (total: number | null, departamentos: { departamento: string; comunidades: number; personas: number }[]) =>
  renderToStaticMarkup(createElement(CieloDeGuatemala, { total, departamentos }));

describe('el cielo de Guatemala', () => {
  it('sin departamentos dice "Las primeras estrellas de Guatemala", nunca un 0, y lleva a /se-arma', () => {
    const html = dibujar(null, []);
    expect(html).toContain('Las primeras estrellas de Guatemala');
    expect(html).toContain('href="/se-arma"');
    expect(html).toContain('Ver qué se arma cerca');
    expect(html).not.toMatch(/>\s*0\s*</);
    expect(html).not.toContain('<li');
  });

  it('con departamentos, los pone por nombre con su cifra y la frase de la semana', () => {
    const html = dibujar(1240, [{ departamento: 'Sololá', comunidades: 2, personas: 40 }, { departamento: 'Alta Verapaz', comunidades: 1, personas: 6 }]);
    expect(html).toContain('Esta semana se movieron');
    expect(html.indexOf('Alta Verapaz')).toBeLessThan(html.indexOf('Sololá'));
    expect(html).toContain('6 personas');
    expect(html).toContain('40 personas');
    expect(html).toContain('href="/se-arma"');
  });
});
