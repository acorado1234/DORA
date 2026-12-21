/** PRUEBA · cancelar unas ganas: el mensaje de la base llega tal cual, una caída no, y el motivo nunca se inventa. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc, maybeSingle, mandar } = vi.hoisted(() => ({ rpc: vi.fn(), maybeSingle: vi.fn(), mandar: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('./mandar-avisos', () => ({ mandarAvisosDespues: mandar }));
vi.mock('./supabase/servidor', () => ({
  crearClienteServidor: async () => ({ rpc, from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }) }),
}));

import { cancelarGanas, motivoDeCancelacion } from './cancelaciones';

const ID = '3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b';

beforeEach(() => vi.resetAllMocks());

describe('cancelar unas ganas', () => {
  it('cancela con el motivo elegido y manda los avisos al teléfono', async () => {
    rpc.mockResolvedValue({ error: null });
    expect(await cancelarGanas(ID, 'clima')).toBeNull();
    expect(rpc).toHaveBeenCalledWith('cancelar_ganas', { p_evento: ID, p_motivo: 'clima' });
    expect(mandar).toHaveBeenCalledOnce();
  });

  it('si la base dice que no, la persona lee por qué y no sale ningún aviso', async () => {
    rpc.mockResolvedValue({ error: { code: 'P0001', message: 'Ya empezó: no se puede cancelar.' } });
    expect(await cancelarGanas(ID, 'clima')).toBe('Ya empezó: no se puede cancelar.');
    expect(mandar).not.toHaveBeenCalled();
  });

  it('si la base se cae, no se enseña el error técnico', async () => {
    rpc.mockResolvedValue({ error: { code: '', message: 'fetch failed' } });
    expect(await cancelarGanas(ID, 'clima')).toBe('No se pudo cancelar. Probá otra vez.');
  });
});

describe('por qué se cancelaron', () => {
  it('lee el motivo; sin fila, con error o con algo desconocido es null', async () => {
    maybeSingle.mockResolvedValueOnce({ data: { motivo: 'lugar' }, error: null });
    expect(await motivoDeCancelacion(ID)).toBe('lugar');
    for (const respuesta of [{ data: null, error: null }, { data: null, error: { message: 'sin conexión' } }, { data: { motivo: 'nuevo' }, error: null }]) {
      maybeSingle.mockResolvedValueOnce(respuesta);
      expect(await motivoDeCancelacion(ID)).toBeNull();
    }
  });
});
