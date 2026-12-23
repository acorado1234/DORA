/** PRUEBA · cuidado, resultados y "Mi seña": "no cargó" se ve como tal, nunca como "no hay casos" ni como un formulario vacío. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ListaLeida } from '@/datos/eventos';

vi.mock('@/app/(con-sesion)/eventos/acciones', () => ({ guardarSenaAccion: async () => ({}) }));

const { SegunLoLeido } = await import('./SegunLoLeido');
const { MiSena } = await import('@/componentes/eventos/MiSena');

const CUIDADO = { que: 'los casos de cuidado', href: '/admin/cuidado', vacio: 'Nadie contó que algo no estuvo bien.' };
const enLista = (filas: string[]) => createElement('ul', null, filas.map((f) => createElement('li', { key: f }, f)));
/** Se llama como función (es de servidor y sin estado) para pasarle la lista a dibujar sin JSX. */
const dibujar = (lista: ListaLeida<string>) => renderToStaticMarkup(SegunLoLeido({ ...CUIDADO, lista, children: enLista }));

describe('una lista del equipo de cuidado', () => {
  it('si no cargó, dice "No pudimos cargar" con "Probar otra vez" y nunca que no hay casos', () => {
    const html = dibujar({ cargo: false, filas: [] });
    expect(html).toContain('No pudimos cargar los casos de cuidado.');
    expect(html).toContain('href="/admin/cuidado"');
    expect(html).toContain('Probar otra vez');
    expect(html).not.toContain(CUIDADO.vacio);
  });

  it('si cargó vacía, dice que no hay casos', () => {
    const html = dibujar({ cargo: true, filas: [] });
    expect(html).toContain(CUIDADO.vacio);
    expect(html).not.toContain('Probar otra vez');
  });

  it('si hay casos, los muestra igual que siempre', () => {
    expect(dibujar({ cargo: true, filas: ['Caminata'] })).toBe('<ul><li>Caminata</li></ul>');
  });
});

describe('Mi seña', () => {
  it('si no cargó, no ofrece el formulario (guardarlo vacío borraba la seña)', () => {
    const html = renderToStaticMarkup(createElement(MiSena, { eventoId: 'abc', actual: { cargo: false, texto: null } }));
    expect(html).toContain('No pudimos cargar tu seña.');
    expect(html).toContain('href="/eventos/abc"');
    expect(html).not.toContain('<form');
  });
});
