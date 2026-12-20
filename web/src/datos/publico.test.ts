/** PRUEBA · si la base falla, un enlace público no dice "ya no están abiertas": la página lanza y lo que adorna sale vacío. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('./supabase/servidor', () => ({ crearClienteServidor: async () => ({ rpc }) }));

import {
  comunidadParaCompartir, confianzaPublicaDeGanas, ganasParaCompartir, ganasPublicasDeComunidad, resultadoPublicoDeGanas, vistaPublicaDeComunidad, vistaPublicaDeGanas,
} from './publico';

const ID = '3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b';
const responde = (data: unknown) => rpc.mockResolvedValue({ data, error: null });

beforeEach(() => rpc.mockReset());

describe('lo público cuando la base falla', () => {
  beforeEach(() => rpc.mockResolvedValue({ data: null, error: { message: 'sin conexión' } }));

  it('lo que decide la página lanza: no se confunde con "no hay"', async () => {
    await expect(vistaPublicaDeGanas(ID, null)).rejects.toThrow('No se pudo leer la vista de las ganas: sin conexión');
    await expect(resultadoPublicoDeGanas(ID)).rejects.toThrow('No se pudo leer cómo terminaron las ganas: sin conexión');
    await expect(vistaPublicaDeComunidad('ajedrez', null)).rejects.toThrow('No se pudo leer la vista de la comunidad: sin conexión');
  });

  it('la tarjeta al compartir y la confianza salen vacías, sin tumbar la página', async () => {
    expect(await ganasParaCompartir(ID, null)).toBeNull();
    expect(await comunidadParaCompartir('ajedrez', null)).toBeNull();
    expect(await confianzaPublicaDeGanas(ID)).toBeNull();
  });

  it('las próximas ganas de una comunidad son null: "no cargó", distinto de "no hay"', async () => {
    expect(await ganasPublicasDeComunidad('ajedrez')).toBeNull();
  });
});

describe('lo público cuando la base responde', () => {
  it('sin filas es null: ya no están abiertas', async () => {
    responde([]);
    for (const leer of [vistaPublicaDeGanas, ganasParaCompartir, vistaPublicaDeComunidad, comunidadParaCompartir]) expect(await leer(ID, null)).toBeNull();
    for (const leer of [resultadoPublicoDeGanas, confianzaPublicaDeGanas]) expect(await leer(ID)).toBeNull();
  });

  it('una comunidad sin ganas próximas da []: la sección no sale', async () => {
    responde([]);
    expect(await ganasPublicasDeComunidad('ajedrez')).toEqual([]);
    responde(null);
    expect(await ganasPublicasDeComunidad('ajedrez')).toEqual([]);
  });

  it('pasa los nombres de la base a los de la app', async () => {
    responde([{ titulo: 'Ajedrez', se_armo: true, llegaron: 6 }]);
    expect(await resultadoPublicoDeGanas(ID)).toEqual({ titulo: 'Ajedrez', seArmo: true, llegaron: 6 });
    responde([{ revisado_este: true, encuentros: 2, llegaron: 9 }]);
    expect(await confianzaPublicaDeGanas(ID)).toEqual({ revisadoEste: true, encuentros: 2, llegaron: 9 });
    responde([{ nombre: 'Ajedrez', forma_de_entrar: 'libre' }]);
    expect(await vistaPublicaDeComunidad('ajedrez', null)).toEqual({ nombre: 'Ajedrez', formaDeEntrar: 'libre' });
  });
});
