/** PRUEBA · leer el punto de encuentro y el enlace: "no hay" y "no cargó" son respuestas distintas. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { from, maybeSingle } = vi.hoisted(() => ({ from: vi.fn(), maybeSingle: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('./mandar-avisos', () => ({ mandarAvisosDespues: vi.fn() }));
vi.mock('./supabase/servidor', () => ({ crearClienteServidor: async () => ({ from }) }));

import { enlaceDe, puntoDeEncuentro } from './eventos';

const ID = '3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b';

beforeEach(() => {
  vi.resetAllMocks();
  from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle }) }) });
});

describe.each([
  { que: 'el punto de encuentro', leer: puntoDeEncuentro, tabla: 'puntos_encuentro', fila: { texto: 'Junto a la fuente' }, texto: 'Junto a la fuente' },
  { que: 'el enlace de un virtual', leer: enlaceDe, tabla: 'eventos_enlaces', fila: { url: 'https://meet.google.com/abc' }, texto: 'https://meet.google.com/abc' },
])('$que', ({ leer, tabla, fila, texto }) => {
  it('con fila, trae el texto', async () => {
    maybeSingle.mockResolvedValue({ data: fila, error: null });
    expect(await leer(ID)).toEqual({ cargo: true, texto });
    expect(from).toHaveBeenCalledWith(tabla);
  });

  it('sin fila, no hay', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await leer(ID)).toEqual({ cargo: true, texto: null });
  });

  it('con error de la base, no cargó', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: { message: 'fetch failed' } });
    expect(await leer(ID)).toEqual({ cargo: false, texto: null });
  });
});
