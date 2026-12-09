/**
 * PRUEBA · HAY MESA 2/2 (s36-2): la columna huecos_lugar.evento_id y la función tomar_hueco en una base
 * en memoria con todas las migraciones. Ana arma unas ganas en el hueco del café y lo toma; Beto llega
 * tarde con otras ganas y no puede duplicarlo; nadie escribe evento_id directo ni ata ganas ajenas.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ADRIAN = '00000000-0000-0000-0000-0000000000ad';
const ANA = '00000000-0000-0000-0000-00000000000a';
const BETO = '00000000-0000-0000-0000-00000000000b';
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const OTRO_CAFE = '00000000-0000-0000-0000-0000000000c2';
const HUECO = '20000000-0000-0000-0000-000000000001';
const QUITADO = '20000000-0000-0000-0000-000000000002';
const GANAS_ANA = '10000000-0000-0000-0000-00000000000a';
const GANAS_BETO = '10000000-0000-0000-0000-00000000000b';
const OTRA_HORA = '10000000-0000-0000-0000-0000000000a2';
const OTRO_LUGAR = '10000000-0000-0000-0000-0000000000a3';
const VIRTUAL = '10000000-0000-0000-0000-0000000000a4';

let db: PGlite;
let cuando: string;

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

const tomar = async (id: string | null, hueco: string, evento: string) =>
  (await como<{ tomado: boolean }>(id, 'select public.tomar_hueco($1, $2) as tomado', [hueco, evento]))[0].tomado;
const quienLoTomo = async () =>
  (await db.query<{ evento_id: string | null }>('select evento_id from huecos_lugar where id = $1', [HUECO])).rows[0].evento_id;

/** Ganas armadas sin pasar por los triggers: aquí solo se prueba el atado al hueco. */
async function ganas(id: string, organizador: string, lugar: string, iniciaEn: string, modalidad = 'presencial') {
  await db.query(
    `insert into eventos (id, organizador_id, titulo, modalidad, lugar_id, inicia_en, cierra_en, minimo)
     values ($1, $2, 'Ajedrez en el café', $3, $4, $5, $5::timestamptz - interval '2 days', 5)`,
    [id, organizador, modalidad, modalidad === 'presencial' ? lugar : null, iniciaEn],
  );
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre] of [[ADRIAN, 'Adrián'], [ANA, 'Ana'], [BETO, 'Beto']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, nombre]);
  }
  await db.query('insert into admins (perfil_id) values ($1)', [ADRIAN]);
  for (const lugar of [CAFE, OTRO_CAFE]) {
    await db.query(`insert into lugares (id, nombre, tipo, direccion, estado, activo) values ($1, 'Café de prueba', 'cafe', 'Zona 4, Ciudad', 'aprobado', true)`, [lugar]);
  }
  cuando = (await db.query<{ t: string }>(`select (date_trunc('hour', now()) + interval '7 days')::text as t`)).rows[0].t;
  await db.query('insert into huecos_lugar (id, lugar_id, inicia_en, cupo, creado_por) values ($1, $2, $3, 6, $4)', [HUECO, CAFE, cuando, ADRIAN]);
  await db.query('insert into huecos_lugar (id, lugar_id, inicia_en, cupo, creado_por, activo) values ($1, $2, $3, 6, $4, false)', [QUITADO, CAFE, cuando, ADRIAN]);
  await ganas(GANAS_ANA, ANA, CAFE, cuando);
  await ganas(GANAS_BETO, BETO, CAFE, cuando);
  await ganas(OTRA_HORA, ANA, CAFE, cuando);
  await db.query(`update eventos set inicia_en = inicia_en + interval '1 hour', cierra_en = cierra_en + interval '1 hour' where id = $1`, [OTRA_HORA]);
  await ganas(OTRO_LUGAR, ANA, OTRO_CAFE, cuando);
  await ganas(VIRTUAL, ANA, CAFE, cuando, 'virtual');
  await db.exec(`set session_replication_role = origin;`);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('hay mesa: tomar un hueco', () => {
  it('sin sesión no se puede tomar', async () => {
    await expect(tomar(null, HUECO, GANAS_ANA)).rejects.toThrow(/permission denied/);
  });

  it('nadie escribe evento_id directo, ni siquiera un admin', async () => {
    await expect(como(ADRIAN, 'update huecos_lugar set evento_id = $1 where id = $2', [GANAS_ANA, HUECO])).rejects.toThrow(/permission denied/);
  });

  it('Beto no puede atar las ganas de Ana', async () => {
    await expect(tomar(BETO, HUECO, GANAS_ANA)).rejects.toThrow(/no son de esta mesa/);
  });

  it('solo valen ganas presenciales en el mismo lugar del catálogo y a la misma hora', async () => {
    for (const evento of [OTRA_HORA, OTRO_LUGAR, VIRTUAL]) {
      await expect(tomar(ANA, HUECO, evento)).rejects.toThrow(/no son de esta mesa/);
    }
    expect(await quienLoTomo()).toBeNull();
  });

  it('un hueco quitado no se toma', async () => {
    await expect(tomar(ANA, QUITADO, GANAS_ANA)).rejects.toThrow(/ya no está/);
  });

  it('Ana toma el hueco con sus ganas y Beto lo ve tomado', async () => {
    expect(await tomar(ANA, HUECO, GANAS_ANA)).toBe(true);
    expect(await como(BETO, 'select evento_id from huecos_lugar where id = $1', [HUECO])).toEqual([{ evento_id: GANAS_ANA }]);
  });

  it('tomarlo otra vez con las mismas ganas no cambia nada', async () => {
    expect(await tomar(ANA, HUECO, GANAS_ANA)).toBe(true);
    expect(await quienLoTomo()).toBe(GANAS_ANA);
  });

  it('Beto llega tarde: no duplica, se queda con "ya hay unas ganas así"', async () => {
    expect(await tomar(BETO, HUECO, GANAS_BETO)).toBe(false);
    expect(await quienLoTomo()).toBe(GANAS_ANA);
  });

  it('las mismas ganas no toman dos huecos', async () => {
    await db.query('update huecos_lugar set activo = true where id = $1', [QUITADO]);
    await expect(tomar(ANA, QUITADO, GANAS_ANA)).rejects.toThrow(/unique|duplicate/);
  });

  it('si Ana cancela sus ganas, el hueco vuelve a estar libre y Beto lo toma', async () => {
    await db.query('update eventos set cancelado = true where id = $1', [GANAS_ANA]);
    expect(await tomar(BETO, HUECO, GANAS_BETO)).toBe(true);
    expect(await quienLoTomo()).toBe(GANAS_BETO);
  });
});
