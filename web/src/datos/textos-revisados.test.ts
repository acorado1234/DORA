/** PRUEBA · los textos que cambiaron: cambiado_en viaja sin tocarse y "cambió otra vez" no se confunde con un error. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc, limit } = vi.hoisted(() => ({ rpc: vi.fn(), limit: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('./supabase/servidor', () => ({
  crearClienteServidor: async () => {
    const consulta = { select: () => consulta, eq: () => consulta, gte: () => consulta, order: () => consulta, limit };
    return { rpc, from: () => consulta };
  },
}));

import { aceptarTexto, textosQueCambiaron, volverAlTextoRevisado } from './textos-revisados';

const ID = '3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b';
const CAMBIADO_EN = '2026-12-20T15:04:05.123456+00:00';

beforeEach(() => { rpc.mockReset(); limit.mockReset(); });

describe('textos que cambiaron después de revisar', () => {
  it('trae el texto revisado y el de hoy, con cambiado_en tal cual llega', async () => {
    limit.mockResolvedValue({ error: null, data: [{
      evento_id: ID, titulo: 'Ajedrez', descripcion: null, cambiado_en: CAMBIADO_EN,
      hoy: { titulo: 'Ajedrez rápido', descripcion: 'Traé tablero.', inicia_en: '2026-12-23T16:00:00+00:00', perfiles: { nombre: 'Prueba Uno' } },
    }] });
    expect(await textosQueCambiaron()).toEqual([{
      eventoId: ID, cambiadoEn: CAMBIADO_EN, iniciaEn: new Date('2026-12-23T16:00:00Z'), organizador: 'Prueba Uno',
      revisado: { titulo: 'Ajedrez', descripcion: null }, hoy: { titulo: 'Ajedrez rápido', descripcion: 'Traé tablero.' },
    }]);
  });

  it('acepta justo el texto que se leyó', async () => {
    rpc.mockResolvedValue({ error: null });
    expect(await aceptarTexto(ID, CAMBIADO_EN)).toBe(true);
    expect(rpc).toHaveBeenCalledWith('aceptar_texto', { p_evento: ID, p_cambiado_en: CAMBIADO_EN });
  });

  it('si cambió otra vez o alguien ya decidió, es false; cualquier otro error lanza', async () => {
    rpc.mockResolvedValue({ error: { message: 'Ese texto ya no está esperando o cambió otra vez. Volvé a leerlo.' } });
    expect(await aceptarTexto(ID, CAMBIADO_EN)).toBe(false);
    rpc.mockResolvedValue({ error: { message: 'Ese texto ya no está esperando revisión.' } });
    expect(await volverAlTextoRevisado(ID)).toBe(false);
    rpc.mockResolvedValue({ error: { message: 'sin conexión' } });
    await expect(volverAlTextoRevisado(ID)).rejects.toThrow('No se pudo volver al texto revisado: sin conexión');
  });
});
