/** PRUEBA · lo que mira el equipo de cuidado y "Mi seña": si la base falla, dicen "no cargó", nunca "no hay nada". */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('./mandar-avisos', () => ({ mandarAvisosDespues: vi.fn() }));
vi.mock('./supabase/servidor', () => ({ crearClienteServidor: async () => ({ from }) }));

import { algoNoEstuvoBien, senasDe, sinConfirmarA12h } from './eventos';

type Respuesta = { data: unknown; error: unknown };
const FALLA: Respuesta = { data: null, error: { message: 'fetch failed' } };
const ID = '3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b';
const OTRA = '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

/** Una consulta de mentira: cualquier filtro devuelve la misma consulta y al esperarla contesta lo de su tabla. */
function consulta(respuesta: Respuesta) {
  const q: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'gte', 'in', 'order', 'limit']) q[m] = () => q;
  q.then = (listo: (r: Respuesta) => unknown) => Promise.resolve(respuesta).then(listo);
  return q;
}
const tablas = (porTabla: Record<string, Respuesta>) => from.mockImplementation((t: string) => consulta(porTabla[t]));

/** Un presencial que terminó hace más de 12 h (empezó hace 20 h y duró 2). */
const PASADO = { id: ID, titulo: 'Caminata', inicia_en: new Date(Date.now() - 20 * 3_600_000).toISOString(), duracion_min: 120, modalidad: 'presencial' };

beforeEach(() => vi.resetAllMocks());

describe('"Algo no estuvo bien" para el equipo', () => {
  it('si la base falla, no cargó', async () => {
    tablas({ todo_bien: FALLA });
    expect(await algoNoEstuvoBien()).toEqual({ cargo: false, filas: [] });
  });

  it('sin casos, cargó vacía', async () => {
    tablas({ todo_bien: { data: [], error: null } });
    expect(await algoNoEstuvoBien()).toEqual({ cargo: true, filas: [] });
  });

  it('con un caso, lo trae', async () => {
    tablas({ todo_bien: { data: [{ evento_id: ID, detalle: 'Me incomodó', creado: PASADO.inicia_en, perfiles: { nombre: 'Prueba' }, eventos: { titulo: 'Caminata', inicia_en: PASADO.inicia_en } }], error: null } });
    const { cargo, filas } = await algoNoEstuvoBien();
    expect(cargo).toBe(true);
    expect(filas.map((f) => [f.titulo, f.nombre, f.detalle])).toEqual([['Caminata', 'Prueba', 'Me incomodó']]);
  });
});

describe('"Sin confirmar a las 12 h"', () => {
  it('si fallan los encuentros, no cargó', async () => {
    tablas({ eventos: FALLA });
    expect(await sinConfirmarA12h()).toEqual({ cargo: false, filas: [] });
  });

  it.each(['llegadas', 'todo_bien'])('si falla %s, no cargó (un número a medias escondería un caso)', async (tabla) => {
    tablas({ eventos: { data: [PASADO], error: null }, llegadas: { data: [{ evento_id: ID, perfil_id: OTRA }], error: null }, todo_bien: { data: [], error: null }, [tabla]: FALLA });
    expect(await sinConfirmarA12h()).toEqual({ cargo: false, filas: [] });
  });

  it('si todo carga, cuenta a quien llegó y no contestó', async () => {
    tablas({ eventos: { data: [PASADO], error: null }, llegadas: { data: [{ evento_id: ID, perfil_id: OTRA }], error: null }, todo_bien: { data: [], error: null } });
    const { cargo, filas } = await sinConfirmarA12h();
    expect(cargo).toBe(true);
    expect(filas.map((f) => [f.titulo, f.llegaron, f.sinConfirmar])).toEqual([['Caminata', 1, 1]]);
  });

  it('sin encuentros pasados, cargó vacía', async () => {
    tablas({ eventos: { data: [], error: null } });
    expect(await sinConfirmarA12h()).toEqual({ cargo: true, filas: [] });
  });
});

describe('las señas', () => {
  it('si la base falla, no cargó', async () => {
    tablas({ senas: FALLA });
    expect(await senasDe(ID)).toEqual({ cargo: false, filas: [] });
  });

  it('sin señas, cargó vacía; con una, la trae', async () => {
    tablas({ senas: { data: [], error: null } });
    expect(await senasDe(ID)).toEqual({ cargo: true, filas: [] });
    tablas({ senas: { data: [{ perfil_id: OTRA, texto: 'camisa roja', perfiles: { nombre: 'Prueba' } }], error: null } });
    expect(await senasDe(ID)).toEqual({ cargo: true, filas: [{ perfilId: OTRA, texto: 'camisa roja', nombre: 'Prueba' }] });
  });
});
