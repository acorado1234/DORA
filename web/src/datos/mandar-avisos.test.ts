/** PRUEBA · sin las dos claves en Vercel, POST /avisos/enviar responde 204 y ni siquiera le habla a la base. */
import { afterEach, describe, expect, it, vi } from 'vitest';

const { pendientes, crearClienteSinSesion } = vi.hoisted(() => ({ pendientes: [] as (() => Promise<void>)[], crearClienteSinSesion: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('next/server', () => ({ after: (tarea: () => Promise<void>) => pendientes.push(tarea) }));
vi.mock('./supabase/sin-sesion', () => ({ crearClienteSinSesion }));

import { POST } from '@/app/avisos/enviar/route';

const PUBLICA = 'NEXT_PUBLIC_VAPID_PUBLIC_KEY';
const PRIVADA = 'VAPID_PRIVATE_KEY';

/** Llama la ruta con estas claves y corre lo que dejó para después de responder. */
async function llamar(publica: string, privada: string): Promise<number> {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'prueba');
  vi.stubEnv(PUBLICA, publica);
  vi.stubEnv(PRIVADA, privada);
  const { status } = POST();
  await Promise.all(pendientes.splice(0).map((tarea) => tarea()));
  return status;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
  crearClienteSinSesion.mockReset();
});

describe('POST /avisos/enviar', () => {
  it('sin claves, o con una sola: 204 y no toca la base', async () => {
    for (const [publica, privada] of [['', ''], ['publica', ''], ['', 'privada']]) expect(await llamar(publica, privada)).toBe(204);
    expect(crearClienteSinSesion).not.toHaveBeenCalled();
  });

  it('si la base falla, igual 204 y el registro no lleva la clave', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-18T12:00:00-06:00'), toFake: ['Date'] });
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
    crearClienteSinSesion.mockReturnValue({ rpc: async () => { throw new Error('clave-secreta'); } });
    expect(await llamar('publica', 'clave-secreta')).toBe(204);
    expect(registro).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(registro.mock.calls)).not.toContain('clave-secreta');
  });
});
