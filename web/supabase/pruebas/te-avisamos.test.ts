/**
 * PRUEBA · TE AVISAMOS (s24-1): la tabla suscripciones_aviso en una base en memoria con todas las
 * migraciones. Uno y Dos guardan el permiso de su teléfono; cada quien ve y quita solo el suyo,
 * nadie lee las llaves y sin sesión no se ve nada.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const UNO = '00000000-0000-0000-0000-000000000001';
const DOS = '00000000-0000-0000-0000-000000000002';
const TELEFONO_UNO = 'https://fcm.googleapis.com/fcm/send/telefono-de-uno';
const TELEFONO_DOS = 'https://web.push.apple.com/telefono-de-dos';

let db: PGlite;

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

const agregar = (id: string, endpoint: string) =>
  como(id, `insert into suscripciones_aviso (endpoint, p256dh, auth) values ($1, 'BNcRdreALRFX', 'tBHItJI5')`, [endpoint]);
const lasQueVe = (id: string | null) => como<{ endpoint: string }>(id, 'select endpoint from suscripciones_aviso order by endpoint');
const quitar = (id: string, endpoint: string) => como(id, 'delete from suscripciones_aviso where endpoint = $1', [endpoint]);
const cuantasHay = async () => Number((await db.query<{ n: number }>('select count(*)::int as n from suscripciones_aviso')).rows[0].n);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre] of [[UNO, 'Uno'], [DOS, 'Dos']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, nombre]);
  }
  await db.exec(`set session_replication_role = origin;`);
  await agregar(UNO, TELEFONO_UNO);
  await agregar(DOS, TELEFONO_DOS);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('te avisamos: cada quien solo lo suyo', () => {
  it('cada persona ve solo su teléfono', async () => {
    expect(await lasQueVe(UNO)).toEqual([{ endpoint: TELEFONO_UNO }]);
    expect(await lasQueVe(DOS)).toEqual([{ endpoint: TELEFONO_DOS }]);
  });

  it('sin sesión no se ve nada', async () => {
    await expect(lasQueVe(null)).rejects.toThrow();
  });

  it('nadie lee las llaves, ni su dueña (solo el envío desde el servidor)', async () => {
    await expect(como(UNO, 'select p256dh, auth from suscripciones_aviso')).rejects.toThrow();
  });

  it('nadie guarda un teléfono a nombre de otra persona', async () => {
    await expect(como(UNO, `insert into suscripciones_aviso (perfil_id, endpoint, p256dh, auth) values ($1, 'https://otro.ejemplo/push/x', 'a', 'b')`, [DOS]))
      .rejects.toThrow();
  });

  it('el mismo teléfono no se guarda dos veces para la misma persona', async () => {
    await expect(agregar(UNO, TELEFONO_UNO)).rejects.toThrow();
  });

  it('un endpoint que no es https no entra', async () => {
    await expect(agregar(UNO, 'http://inseguro.ejemplo/push/x')).rejects.toThrow();
  });

  it('nadie cambia una suscripción: se quita y se agrega', async () => {
    await expect(como(UNO, `update suscripciones_aviso set endpoint = 'https://otro.ejemplo/push/y'`)).rejects.toThrow();
  });

  it('Uno no puede quitar la de Dos', async () => {
    await quitar(UNO, TELEFONO_DOS);
    expect(await cuantasHay()).toBe(2);
  });

  it('cada quien quita la suya', async () => {
    await quitar(DOS, TELEFONO_DOS);
    expect(await lasQueVe(DOS)).toEqual([]);
    expect(await lasQueVe(UNO)).toEqual([{ endpoint: TELEFONO_UNO }]);
  });
});
