/**
 * PRUEBA · BLOQUEAR A UNA PERSONA (s46-1): la tabla bloqueos y las funciones
 * hay_bloqueo() y con_bloqueo() en una base en memoria con todas las migraciones.
 * Ana bloquea a Beto: Beto nunca se entera, Carla no puede meterse y Ana lo quita.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-00000000000a';
const BETO = '00000000-0000-0000-0000-00000000000b';
const CARLA = '00000000-0000-0000-0000-00000000000c';

let db: PGlite;

/** Corre una consulta con la sesión de alguien y devuelve sus filas. */
async function como<T>(id: string, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false);`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const bloqueosQueVe = (id: string) => como<{ bloqueada: string }>(id, 'select bloqueada from bloqueos');
const hayBloqueo = async (id: string, a: string, b: string) =>
  (await como<{ hay: boolean }>(id, 'select public.hay_bloqueo($1, $2) as hay', [a, b]))[0].hay;

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto'], [CARLA, 'Carla']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, nombre]);
  }
  await db.exec(`set session_replication_role = origin;`);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('bloquear a una persona', () => {
  it('Ana bloquea a Beto y solo ella ve la fila', async () => {
    await como(ANA, 'insert into bloqueos (bloqueada) values ($1)', [BETO]);
    expect(await bloqueosQueVe(ANA)).toEqual([{ bloqueada: BETO }]);
    expect(await bloqueosQueVe(BETO)).toEqual([]);
    expect(await bloqueosQueVe(CARLA)).toEqual([]);
  });

  it('las dos saben que hay un bloqueo, sin saber quién lo puso; Carla no puede preguntar por ellas', async () => {
    expect(await hayBloqueo(ANA, ANA, BETO)).toBe(true);
    expect(await hayBloqueo(BETO, BETO, ANA)).toBe(true);
    expect(await hayBloqueo(CARLA, ANA, BETO)).toBe(false);
    expect(await hayBloqueo(CARLA, CARLA, ANA)).toBe(false);
  });

  it('con_bloqueo filtra una lista en las dos direcciones', async () => {
    const lista = [ANA, BETO, CARLA];
    expect(await como(BETO, 'select public.con_bloqueo($1) as id', [lista])).toEqual([{ id: ANA }]);
    expect(await como(ANA, 'select public.con_bloqueo($1) as id', [lista])).toEqual([{ id: BETO }]);
    expect(await como(CARLA, 'select public.con_bloqueo($1) as id', [lista])).toEqual([]);
  });

  it('Carla no puede bloquear en nombre de Ana', async () => {
    await expect(como(CARLA, 'insert into bloqueos (quien_bloquea, bloqueada) values ($1, $2)', [ANA, CARLA])).rejects.toThrow(/permission denied/);
  });

  it('nadie se bloquea a sí misma', async () => {
    await expect(como(CARLA, 'insert into bloqueos (bloqueada) values ($1)', [CARLA])).rejects.toThrow(/bloqueos_no_a_una_misma/);
  });

  it('sin sesión no se lee ni se pregunta nada', async () => {
    await db.exec(`set role anon;`);
    try {
      await expect(db.query('select * from bloqueos')).rejects.toThrow(/permission denied/);
      await expect(db.query('select public.hay_bloqueo($1, $2)', [ANA, BETO])).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec(`reset role;`);
    }
  });

  it('Beto no puede quitar el bloqueo de Ana; Ana sí', async () => {
    await como(BETO, 'delete from bloqueos where quien_bloquea = $1', [ANA]);
    expect(await bloqueosQueVe(ANA)).toEqual([{ bloqueada: BETO }]);
    await como(ANA, 'delete from bloqueos where bloqueada = $1', [BETO]);
    expect(await bloqueosQueVe(ANA)).toEqual([]);
    expect(await hayBloqueo(BETO, BETO, ANA)).toBe(false);
  });
});
