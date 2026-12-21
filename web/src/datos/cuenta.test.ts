/** PRUEBA · borrar la cuenta no deja fotos perdidas: si una no se pudo leer o quitar, la cuenta sigue y se puede probar otra vez. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Base = { fotos: Record<string, string[]>; fallaAlLeer: string | null; fallaAlQuitar: string | null; pasos: string[] };
const base = vi.hoisted((): Base => ({ fotos: {}, fallaAlLeer: null, fallaAlQuitar: null, pasos: [] }));

const SIN_CONEXION = { data: null, error: { message: 'sin conexión' } };

/** La base de mentira entrega como máximo 1000 filas por vez, igual que la real. */
function tabla(nombre: string) {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    order: () => consulta,
    range: async (desde: number, hasta: number) => {
      if (base.fallaAlLeer === nombre) return SIN_CONEXION;
      const filas = (base.fotos[nombre] ?? []).slice(desde, Math.min(hasta + 1, desde + 1000));
      return { data: filas.map((ruta) => ({ ruta })), error: null };
    },
  };
  return consulta;
}

const carpeta = (nombre: string) => ({
  remove: async (rutas: string[]) => {
    if (base.fallaAlQuitar === nombre) return SIN_CONEXION;
    base.pasos.push(`quitar ${rutas.length} de ${nombre}`);
    return { data: [], error: null };
  },
});

vi.mock('server-only', () => ({}));
vi.mock('./mandar-avisos', () => ({ mandarAvisosDespues: () => base.pasos.push('avisar a quienes iban') }));
vi.mock('./supabase/servidor', () => ({
  crearClienteServidor: async () => ({
    from: tabla,
    storage: { from: carpeta },
    rpc: async (funcion: string) => { base.pasos.push(funcion); return { data: null, error: null }; },
    auth: { signOut: async () => { base.pasos.push('cerrar sesión'); } },
  }),
}));

import { borrarMiCuenta } from './cuenta';

beforeEach(() => {
  Object.assign(base, {
    fotos: { perfil_fotos: ['p1'], salida_fotos: ['s1', 's2'], recuerdos: ['r1'], publicacion_fotos: ['c1'] },
    fallaAlLeer: null, fallaAlQuitar: null, pasos: [],
  });
});

describe('borrar mi cuenta', () => {
  it('quita las fotos de las cuatro carpetas y recién después borra la cuenta', async () => {
    await borrarMiCuenta('yo');
    expect(base.pasos.slice(0, 4).sort()).toEqual(['quitar 1 de comunidades', 'quitar 1 de perfiles', 'quitar 1 de recuerdos', 'quitar 2 de salidas']);
    expect(base.pasos.slice(4)).toEqual(['borrar_mi_cuenta', 'avisar a quienes iban', 'cerrar sesión']);
  });

  it.each(['perfil_fotos', 'salida_fotos', 'recuerdos', 'publicacion_fotos'])('si no se pudo leer %s, la cuenta sigue y no se quita nada', async (nombre) => {
    base.fallaAlLeer = nombre;
    await expect(borrarMiCuenta('yo')).rejects.toThrow('No se pudo leer tus fotos: sin conexión');
    expect(base.pasos).toEqual([]);
  });

  it.each(['perfiles', 'salidas', 'recuerdos', 'comunidades'])('si no se pudo quitar una foto de %s, la cuenta sigue', async (nombre) => {
    base.fallaAlQuitar = nombre;
    await expect(borrarMiCuenta('yo')).rejects.toThrow('No se pudo quitar tus fotos: sin conexión');
    expect(base.pasos).not.toContain('borrar_mi_cuenta');
  });

  it('con más de 1000 fotos, las quita todas', async () => {
    base.fotos = { salida_fotos: Array.from({ length: 2300 }, (_, i) => `s${i}`) };
    await borrarMiCuenta('yo');
    expect(base.pasos).toEqual(['quitar 1000 de salidas', 'quitar 1000 de salidas', 'quitar 300 de salidas', 'borrar_mi_cuenta', 'avisar a quienes iban', 'cerrar sesión']);
  });

  it('sin fotos, borra la cuenta igual', async () => {
    base.fotos = {};
    await borrarMiCuenta('yo');
    expect(base.pasos).toEqual(['borrar_mi_cuenta', 'avisar a quienes iban', 'cerrar sesión']);
  });
});
