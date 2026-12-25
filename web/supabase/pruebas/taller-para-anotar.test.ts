/**
 * PRUEBA · GANAS DEL TALLER (s69-2): taller_para_anotar() da el id de un taller activo por su código, para que
 * quien crea su perfil desde /taller/CODIGO pueda anotar 'taller' sin leer la tabla de talleres.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ADMIN, NUEVA] = [1, 2].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const GANAS = '10000000-0000-0000-0000-000000000001';
const [ACTIVO, APAGADO] = ['20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002'];

let db: PGlite;

async function con(rol: 'anon' | 'authenticated', persona: string, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${rol}; select set_config('request.jwt.claim.sub', '${persona}', false);`);
  try {
    return (await db.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const paraAnotar = (codigo: string) => con('authenticated', NUEVA, 'select taller_para_anotar($1) as id', [codigo]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const [i, id] of [ADMIN, NUEVA].entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en, creado) values ($1, $2, 'Docente', '{matematica}', now(), now())`, [id, `Persona ${i + 1}`]);
  }
  await db.query(`insert into eventos (id, titulo, organizador_id, modalidad, minimo, revision, inicia_en, cierra_en)
    values ($1, 'Taller de IA', $2, 'virtual', 5, 'no_requiere', now() + interval '7 days', now() + interval '6 days')`, [GANAS, ADMIN]);
  await db.query(`insert into talleres (id, codigo, nombre, evento_id, activo, creado_por) values
    ($1, 'IA2027', 'IA · Colegio de prueba', $3, true, $4), ($2, 'VIEJO01', 'Otro taller', $3, false, $4)`, [ACTIVO, APAGADO, GANAS, ADMIN]);
  await db.exec('set session_replication_role = origin');
}, 60_000);

afterAll(async () => db?.close());

describe('taller_para_anotar()', () => {
  it('da el id de un taller activo, en minúsculas o con espacios también', async () => {
    expect(await paraAnotar('IA2027')).toEqual([{ id: ACTIVO }]);
    expect(await paraAnotar(' ia2027 ')).toEqual([{ id: ACTIVO }]);
  });

  it('nada si está apagado o el código no existe', async () => {
    expect(await paraAnotar('VIEJO01')).toEqual([{ id: null }]);
    expect(await paraAnotar('NOEXISTE')).toEqual([{ id: null }]);
  });

  it('con el id, la persona nueva anota su origen de taller', async () => {
    const [{ id }] = await paraAnotar('ia2027');
    await con('authenticated', NUEVA, "insert into origen_de_perfil (perfil_id, llego_de, taller_id) values ($1, 'taller', $2)", [NUEVA, id]);
    expect((await db.query('select llego_de, taller_id from origen_de_perfil where perfil_id = $1', [NUEVA])).rows).toEqual([{ llego_de: 'taller', taller_id: ACTIVO }]);
  });

  it('sin sesión no se puede', async () => {
    await expect(con('anon', '', "select taller_para_anotar('IA2027')")).rejects.toThrow(/permission denied/);
  });
});
