/** PRUEBA · VISTA PÚBLICA DE UNA COMUNIDAD: si las próximas ganas no cargaron, "Lo que viene" lo dice y deja probar otra vez. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { GanasPublica, VistaPublicaComunidad } from '@/datos/publico';

vi.mock('@/app/(con-sesion)/comunidades/acciones', () => ({ entrarAComunidadSinCuentaAccion: async () => {} }));

const { VistaPublicaDeComunidad } = await import('./VistaPublica');

const VISTA = { nombre: 'Ajedrez', area: 'juegos', descripcion: null, miembros: 4, invita: null, formaDeEntrar: 'libre' } as unknown as VistaPublicaComunidad;
const AJEDREZ: GanasPublica = { id: 'abc', titulo: 'Ajedrez en el parque', dia: '2026-12-19', zona: 'Zona 10', modalidad: 'presencial', minimo: 5, van: 4 };
const dibujar = (ganas: GanasPublica[] | null, codigo: string | null = null) =>
  renderToStaticMarkup(createElement(VistaPublicaDeComunidad, { slug: 'ajedrez', codigo, vista: VISTA, ganas }));

describe('"Lo que viene" en la vista pública', () => {
  it('si no cargó, lo dice y "Probar otra vez" vuelve a pedir la misma página', () => {
    const html = dibujar(null);
    expect(html).toContain('No pudimos cargar lo que viene.');
    expect(html).toContain('href="/comunidades/ajedrez"');
    expect(html).toContain('Probar otra vez');
  });

  it('al probar otra vez no se pierde quién invitó', () => {
    expect(dibujar(null, 'K7P2QX')).toContain('href="/comunidades/ajedrez?de=K7P2QX"');
  });

  it('sin ganas próximas la sección no sale, como antes', () => {
    const html = dibujar([]);
    expect(html).not.toContain('Lo que viene');
    expect(html).not.toContain('No pudimos cargar');
  });

  it('con ganas, cada una lleva a su página y no hay aviso de error', () => {
    const html = dibujar([AJEDREZ]);
    expect(html).toContain('href="/eventos/abc"');
    expect(html).toContain('Ajedrez en el parque');
    expect(html).not.toContain('No pudimos cargar');
  });
});
