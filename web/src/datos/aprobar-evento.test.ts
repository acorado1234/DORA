/** PRUEBA · aprobar unas ganas: a la base le llega el texto que se leyó, y "cambió mientras lo leías" no se confunde con un error. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('./supabase/servidor', () => ({ crearClienteServidor: async () => ({ rpc }) }));

import { aprobarEvento } from './eventos';

const ID = '3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b';
const LEIDO = { titulo: 'Ajedrez', descripcion: 'Uno\nDos' };

beforeEach(() => rpc.mockReset());

describe('aprobar solo lo que se leyó', () => {
  it('manda el título y la descripción tal cual se vieron, también sin descripción', async () => {
    rpc.mockResolvedValue({ error: null });
    expect(await aprobarEvento(ID, LEIDO)).toBe(true);
    expect(rpc).toHaveBeenLastCalledWith('aprobar_evento_leido', { p_evento: ID, p_titulo: 'Ajedrez', p_descripcion: 'Uno\nDos' });
    await aprobarEvento(ID, { titulo: 'Ajedrez', descripcion: null });
    expect(rpc).toHaveBeenLastCalledWith('aprobar_evento_leido', { p_evento: ID, p_titulo: 'Ajedrez', p_descripcion: null });
  });

  it('si el texto cambió es false; cualquier otro error lanza', async () => {
    rpc.mockResolvedValue({ error: { message: 'Cambió el texto mientras lo leías. Leelo otra vez.' } });
    expect(await aprobarEvento(ID, LEIDO)).toBe(false);
    rpc.mockResolvedValue({ error: { message: 'Ese evento no está esperando revisión.' } });
    await expect(aprobarEvento(ID, LEIDO)).rejects.toThrow('No se pudo aprobar las ganas: Ese evento no está esperando revisión.');
  });
});
