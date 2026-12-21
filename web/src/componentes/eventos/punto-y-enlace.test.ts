/** PRUEBA · si el punto de encuentro o el enlace no cargaron, la página lo dice y no ofrece un formulario vacío. */
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { DatoLeido, Evento } from '@/datos/eventos';

vi.mock('@/app/(con-sesion)/eventos/acciones', () => ({ guardarPuntoAccion: async () => ({}) }));

const { EnlaceSinCargar, PuntoDeQuienOrganiza, PuntoSinCargar } = await import('./PuntoYEnlace');

const NO_CARGO: DatoLeido = { cargo: false, texto: null };
const NO_HAY: DatoLeido = { cargo: true, texto: null };
const VOY = { voy: true, organizo: false, soyAdmin: false };
const ORGANIZO = { voy: true, organizo: true, soyAdmin: false };
const DE_VISITA = { voy: false, organizo: false, soyAdmin: false };
const EN_PERSONA = { id: 'abc', modalidad: 'presencial', cancelado: false, minimo: 5, inscritos: 5 } as Evento;
const VIRTUAL = { ...EN_PERSONA, modalidad: 'virtual' } as Evento;

const dibujarPunto = (punto: DatoLeido, quien: typeof VOY) => renderToStaticMarkup(createElement(Fragment, null,
  createElement(PuntoSinCargar, { evento: EN_PERSONA, quien, punto }), createElement(PuntoDeQuienOrganiza, { evento: EN_PERSONA, quien, punto })));
const dibujarEnlace = (enlace: DatoLeido, quien: typeof VOY) => renderToStaticMarkup(createElement(EnlaceSinCargar, { evento: VIRTUAL, quien, enlace }));

describe('el punto de encuentro en la página', () => {
  it('si no cargó, quien va lo lee y puede probar otra vez', () => {
    const html = dibujarPunto(NO_CARGO, VOY);
    expect(html).toContain('No pudimos cargar el punto de encuentro.');
    expect(html).toContain('href="/eventos/abc"');
    expect(html).toContain('Probar otra vez');
  });

  it('si no cargó, quien organiza ve la línea y nunca el formulario vacío', () => {
    const html = dibujarPunto(NO_CARGO, ORGANIZO);
    expect(html).toContain('No pudimos cargar el punto de encuentro.');
    expect(html).not.toContain('<form');
  });

  it('si no hay punto, quien organiza lo puede poner y no hay aviso de error', () => {
    const html = dibujarPunto(NO_HAY, ORGANIZO);
    expect(html).toContain('<form');
    expect(html).not.toContain('No pudimos cargar');
  });

  it('si ya hay, el formulario lo trae puesto', () => {
    expect(dibujarPunto({ cargo: true, texto: 'Junto a la fuente' }, ORGANIZO)).toContain('value="Junto a la fuente"');
  });

  it('a quien no va no se le dice nada: para esa persona se ve al sumarse', () => {
    expect(dibujarPunto(NO_CARGO, DE_VISITA)).toBe('');
  });
});

describe('el enlace de un virtual en la página', () => {
  it('si no cargó, quien va a unas ya armadas lo lee y puede probar otra vez', () => {
    const html = dibujarEnlace(NO_CARGO, VOY);
    expect(html).toContain('No pudimos cargar el enlace de la reunión.');
    expect(html).toContain('href="/eventos/abc"');
  });

  it('si no hay enlace, no hay aviso de error', () => {
    expect(dibujarEnlace(NO_HAY, VOY)).toBe('');
  });
});
