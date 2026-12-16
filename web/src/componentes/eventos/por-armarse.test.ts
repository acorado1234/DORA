/** PRUEBA · /SE-ARMA (pantalla): con ganas lleva a cada una; sin ganas invita a armar las primeras; si falla la base, lo dice. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { GanasPublica } from '@/datos/publico';
import { PorArmarse } from './PorArmarse';

const dibujar = (ganas: GanasPublica[] | null) => renderToStaticMarkup(createElement(PorArmarse, { ganas }));
const AJEDREZ: GanasPublica = { id: 'abc', titulo: 'Ajedrez en el parque', dia: '2026-12-19', zona: 'Zona 10', modalidad: 'presencial', minimo: 5, van: 4 };

describe('lo que se está armando', () => {
  it('cada fila dice cuántos faltan, qué, qué día y dónde, y lleva a esas ganas', () => {
    const html = dibujar([AJEDREZ]);
    expect(html).toContain('href="/eventos/abc"');
    for (const texto of ['Falta 1', 'Ajedrez en el parque', 'sáb 19 dic', 'Zona 10', 'Tengo ganas de otra cosa']) expect(html).toContain(texto);
  });

  it('sin ganas abiertas, invita a armar las primeras', () => {
    const html = dibujar([]);
    expect(html).toContain('Todavía no hay ganas abiertas');
    expect(html).toContain('href="/ganas/nueva"');
  });

  it('si no se pudieron leer, no dice que no hay', () => {
    const html = dibujar(null);
    expect(html).toContain('No pudimos cargar las ganas');
    expect(html).not.toContain('Todavía no hay');
  });
});
