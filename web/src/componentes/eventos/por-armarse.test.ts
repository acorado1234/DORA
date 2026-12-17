/** PRUEBA · /SE-ARMA (pantalla): con ganas lleva a cada una; sin ganas invita a armar las primeras; si falla la base, lo dice. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { GanasPublica } from '@/datos/publico';
import { ideasParaPersona } from '@/dominio/ideas';
import { PorArmarse } from './PorArmarse';

const IDEAS = ideasParaPersona([], new Date('2026-11-27T23:00:00Z'));
const dibujar = (ganas: GanasPublica[] | null, ideas = IDEAS) => renderToStaticMarkup(createElement(PorArmarse, { ganas, ideas }));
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

  it('sin ganas abiertas, las ideas van marcadas como ideas y nunca parecen ganas de alguien', () => {
    const html = dibujar([]);
    for (const idea of IDEAS) expect(html).toContain(`href="/ganas/nueva?idea=${idea.id}"`);
    expect(html).toContain('>Idea<');
    for (const deGanas of ['Yo también', 'Faltan', 'Falta 1', '/eventos/']) expect(html).not.toContain(deGanas);
  });

  it('con ganas de verdad, o si no se pudieron leer, no salen ideas', () => {
    for (const ganas of [[AJEDREZ], null]) expect(dibujar(ganas)).not.toContain('Ideas para esta semana');
  });

  it('si no se pudieron leer, no dice que no hay', () => {
    const html = dibujar(null);
    expect(html).toContain('No pudimos cargar las ganas');
    expect(html).not.toContain('Todavía no hay');
  });
});
