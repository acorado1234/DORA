/**
 * PRUEBA · TARJETAS CERRADAS (s77-1): tarjetas_cerradas en una base en memoria con todas las migraciones.
 * Cada quien cierra, ve y quita solo lo suyo; anon no puede nada; solo los tipos de la lista.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { TIPOS_DE_TARJETA } from '../../src/dominio/hace-un-mes';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ANA, BETO] = [1, 2].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const ENCUENTRO = '00000000-0000-0000-0000-0000000000e1';

let db: PGlite;

async function con(persona: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${persona ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${persona ?? ''}', false);`);
  try {
    return (await db.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const cerrar = (persona: string | null, tipo = 'hace_un_mes', clave = ENCUENTRO) =>
  con(persona, 'insert into tarjetas_cerradas (tipo, clave) values ($1, $2)', [tipo, clave]);
const misCerradas = (persona: string | null) => con(persona, 'select perfil_id, tipo, clave from tarjetas_cerradas');

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const id of [ANA, BETO]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Persona', 'Docente', '{matematica}', now())`, [id]);
  }
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from tarjetas_cerradas');
});

afterAll(async () => {
  await db?.close();
});

describe('tarjetas_cerradas', () => {
  it('los tipos de la base son los mismos que los del dominio', async () => {
    for (const tipo of TIPOS_DE_TARJETA) await cerrar(ANA, tipo);
    expect((await misCerradas(ANA)).map((f) => f.tipo).sort()).toEqual([...TIPOS_DE_TARJETA].sort());
  });

  it('quien cierra queda como dueña, sin elegirlo, y solo ella la ve', async () => {
    await cerrar(ANA);
    expect(await misCerradas(ANA)).toEqual([{ perfil_id: ANA, tipo: 'hace_un_mes', clave: ENCUENTRO }]);
    expect(await misCerradas(BETO)).toEqual([]);
  });

  it('nadie cierra a nombre de otra persona', async () => {
    await expect(con(BETO, 'insert into tarjetas_cerradas (perfil_id, tipo, clave) values ($1, $2, $3)', [ANA, 'hace_un_mes', ENCUENTRO]))
      .rejects.toThrow(/permission denied/);
  });

  it('otra persona no borra mis filas; yo sí', async () => {
    await cerrar(ANA);
    await con(BETO, 'delete from tarjetas_cerradas');
    expect(await misCerradas(ANA)).toHaveLength(1);
    await con(ANA, 'delete from tarjetas_cerradas');
    expect(await misCerradas(ANA)).toEqual([]);
  });

  it('un tipo fuera de la lista falla y la misma tarjeta no se cierra dos veces', async () => {
    await expect(cerrar(ANA, 'otra_cosa')).rejects.toThrow(/check constraint/);
    await cerrar(ANA);
    await expect(cerrar(ANA)).rejects.toThrow(/duplicate key/);
  });

  it('anon no ve ni cierra nada', async () => {
    await cerrar(ANA);
    await expect(misCerradas(null)).rejects.toThrow(/permission denied/);
    await expect(cerrar(null)).rejects.toThrow(/permission denied/);
  });

  it('si la cuenta se borra, sus tarjetas se van con ella', async () => {
    await cerrar(BETO);
    await db.query('delete from perfiles where id = $1', [BETO]);
    expect((await db.query('select 1 from tarjetas_cerradas where perfil_id = $1', [BETO])).rows).toEqual([]);
  });
});
