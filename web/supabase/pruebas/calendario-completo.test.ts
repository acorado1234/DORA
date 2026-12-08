/**
 * PRUEBA · TODO EN TU CALENDARIO (s39-1): la clave privada de cada persona y
 * encuentros_de_calendario() en una base en memoria con todas las migraciones.
 * Con la clave de Ana salen solo sus encuentros armados; nunca los de Beto ni nada privado.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-00000000000a';
const BETO = '00000000-0000-0000-0000-00000000000b';
const CARLA = '00000000-0000-0000-0000-00000000000c';
const SIN_PERFIL = '00000000-0000-0000-0000-00000000000d';

const ARMADO = '10000000-0000-0000-0000-000000000001';
const SIN_ARMAR = '10000000-0000-0000-0000-000000000002';
const CANCELADO = '10000000-0000-0000-0000-000000000003';
const DE_BETO_Y_CARLA = '10000000-0000-0000-0000-000000000004';
const MUY_LEJOS = '10000000-0000-0000-0000-000000000005';

let db: PGlite;

const enHoras = (horas: number) => new Date(Date.now() + horas * 3_600_000).toISOString();

/** Corre una consulta con la sesión de alguien (o sin sesión) y devuelve sus filas. */
async function como<T>(id: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(id
    ? `set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false);`
    : `set role anon;`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const miClave = async (id: string) => (await como<{ clave: string }>(id, 'select public.mi_clave_calendario() as clave'))[0].clave;
const encuentrosCon = (clave: string) =>
  como<Record<string, unknown>>(null, 'select * from public.encuentros_de_calendario($1)', [clave]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto'], [CARLA, 'Carla']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, nombre]);
  }
  await db.query('insert into auth.users (id) values ($1)', [SIN_PERFIL]);
  const evento = `insert into eventos (id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, cancelado) values ($1, $2, $3, 'virtual', $4, $4, 5, $5)`;
  await db.query(evento, [ARMADO, BETO, 'Club de lectura', enHoras(48), false]);
  await db.query(evento, [SIN_ARMAR, BETO, 'Caminata del sábado', enHoras(72), false]);
  await db.query(evento, [CANCELADO, BETO, 'Ajedrez, en el parque', enHoras(96), true]);
  await db.query(evento, [DE_BETO_Y_CARLA, BETO, 'Taller de cerámica', enHoras(24), false]);
  await db.query(evento, [MUY_LEJOS, BETO, 'Viaje a Atitlán', enHoras(24 * 90), false]);
  // Beto aparta 4 cupos: con una persona más, las ganas llegan a 5 y se arman.
  const inscripciones = [
    [ARMADO, ANA, 1], [ARMADO, BETO, 4], [SIN_ARMAR, ANA, 1], [CANCELADO, ANA, 1], [CANCELADO, BETO, 4],
    [DE_BETO_Y_CARLA, BETO, 4], [DE_BETO_Y_CARLA, CARLA, 1], [MUY_LEJOS, ANA, 1], [MUY_LEJOS, BETO, 4],
  ];
  for (const [evento_id, perfil_id, cupos] of inscripciones) {
    await db.query('insert into inscripciones (evento_id, perfil_id, cupos) values ($1, $2, $3)', [evento_id, perfil_id, cupos]);
  }
  await db.exec(`set session_replication_role = origin;`);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('todo en tu calendario', () => {
  it('la clave de Ana es secreta, larga y siempre la misma hasta que la cambie', async () => {
    const clave = await miClave(ANA);
    expect(clave).toMatch(/^[0-9a-f]{64}$/);
    expect(await miClave(ANA)).toBe(clave);
    expect(await como(ANA, 'select clave from claves_calendario')).toEqual([{ clave }]);
    expect(await como(BETO, 'select clave from claves_calendario')).toEqual([]);
  });

  it('con la clave de Ana salen solo sus encuentros armados (y el cancelado, para tacharlo)', async () => {
    const filas = await encuentrosCon(await miClave(ANA));
    expect(filas.map((f) => [f.id, f.cancelado])).toEqual([[ARMADO, false], [CANCELADO, true]]);
  });

  it('nunca trae seña, punto de encuentro ni quiénes van', async () => {
    const [fila] = await encuentrosCon(await miClave(ANA));
    expect(Object.keys(fila).sort()).toEqual([
      'cancelado', 'costo', 'duracion_min', 'id', 'inicia_en', 'lugar_direccion', 'lugar_nombre', 'minimo', 'modalidad', 'titulo',
    ]);
  });

  it('Beto ve los suyos, nunca los de Ana por su clave', async () => {
    const filas = await encuentrosCon(await miClave(BETO));
    expect(filas.map((f) => f.id)).toEqual([DE_BETO_Y_CARLA, ARMADO, CANCELADO]);
  });

  it('cambiar la clave deja la vieja sin servir', async () => {
    const vieja = await miClave(ANA);
    const [{ clave: nueva }] = await como<{ clave: string }>(ANA, 'select public.cambiar_clave_calendario() as clave');
    expect(nueva).not.toBe(vieja);
    expect(await encuentrosCon(vieja)).toEqual([]);
    expect(await encuentrosCon(nueva)).toHaveLength(2);
  });

  it('una clave inventada o mal formada no trae nada y no existe', async () => {
    const existe = async (clave: string) =>
      (await como<{ existe: boolean }>(null, 'select public.clave_calendario_existe($1) as existe', [clave]))[0].existe;
    expect(await encuentrosCon('0'.repeat(64))).toEqual([]);
    expect(await encuentrosCon("' or 1=1 --")).toEqual([]);
    expect(await existe('0'.repeat(64))).toBe(false);
    expect(await existe("' or 1=1 --")).toBe(false);
    expect(await existe(await miClave(ANA))).toBe(true);
  });

  it('sin perfil (ni sesión) no hay clave', async () => {
    await expect(como(SIN_PERFIL, 'select public.mi_clave_calendario()')).rejects.toThrow(/Necesitás un perfil/);
    await expect(como(null, 'select public.mi_clave_calendario()')).rejects.toThrow(/permission denied/);
    await expect(como(null, 'select * from claves_calendario')).rejects.toThrow(/permission denied/);
  });

  it('nadie escribe la tabla a mano', async () => {
    await expect(como(CARLA, `insert into claves_calendario (perfil_id, clave) values ($1, $2)`, [CARLA, 'a'.repeat(64)])).rejects.toThrow(/permission denied/);
  });
});
