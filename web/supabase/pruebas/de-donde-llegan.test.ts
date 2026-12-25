/**
 * PRUEBA · DE DÓNDE LLEGAN (t05): origen_de_perfil y llegaron_por() en una base en memoria con todas las migraciones.
 * Cada quien anota su origen una vez, al crear el perfil; nadie lo lee ni lo cambia; solo un admin ve conteos.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ADMIN, NUEVA, SUMADA, LLEGO, SIN_VERIFICAR, VIEJA, OTRA] = [1, 2, 3, 4, 5, 6, 7].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const GANAS = '10000000-0000-0000-0000-000000000001';

let db: PGlite;

async function con(rol: 'anon' | 'authenticated', persona: string, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${rol}; select set_config('request.jwt.claim.sub', '${persona}', false);`);
  try {
    return (await db.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const anotar = (persona: string, origen: string, dePerfil = persona) =>
  con('authenticated', persona, 'insert into origen_de_perfil (perfil_id, llego_de) values ($1, $2)', [dePerfil, origen]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const [i, id] of [ADMIN, NUEVA, SUMADA, LLEGO, SIN_VERIFICAR, VIEJA, OTRA].entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en, creado) values ($1, $2, 'Docente', '{matematica}', now(), now() - $3::interval)`,
      [id, `Persona ${i + 1}`, id === VIEJA ? '40 days' : '0 days']);
  }
  await db.query('insert into admins (perfil_id) values ($1)', [ADMIN]);
  await db.query(`insert into eventos (id, titulo, organizador_id, modalidad, minimo, inicia_en, cierra_en)
    values ($1, 'Ajedrez', $2, 'virtual', 5, now() - interval '1 day', now() - interval '2 days')`, [GANAS, ADMIN]);
  for (const id of [SUMADA, LLEGO, SIN_VERIFICAR, OTRA]) await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [GANAS, id]);
  await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true), ($1, $3, false)', [GANAS, LLEGO, SIN_VERIFICAR]);
  await db.query(`insert into origen_de_perfil (perfil_id, llego_de) values ($1, 'tiktok')`, [VIEJA]);
  await db.exec('set session_replication_role = origin');
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('anotar de dónde llegó', () => {
  it('cada quien anota el suyo al crear su perfil, una sola vez', async () => {
    for (const id of [NUEVA, SUMADA, LLEGO, SIN_VERIFICAR]) await anotar(id, 'tiktok');
    await anotar(OTRA, 'instagram');
    await expect(anotar(NUEVA, 'whatsapp')).rejects.toThrow(/duplicate key/);
  });

  it('rechaza lo que no está en la lista, el de otra persona y un perfil que ya no es nuevo', async () => {
    await expect(anotar(ADMIN, 'facebook')).rejects.toThrow(/check constraint/);
    await expect(anotar(NUEVA, 'tiktok', ADMIN)).rejects.toThrow(/row-level security/);
    await db.query('delete from origen_de_perfil where perfil_id = $1', [VIEJA]);
    await expect(anotar(VIEJA, 'tiktok')).rejects.toThrow(/row-level security/);
    await db.query(`insert into origen_de_perfil (perfil_id, llego_de) values ($1, 'tiktok')`, [VIEJA]);
  });

  it('nadie lo cambia, lo quita ni lo lee: ni su dueña ni un admin', async () => {
    for (const persona of [NUEVA, ADMIN]) {
      await expect(con('authenticated', persona, `update origen_de_perfil set llego_de = 'otro'`)).rejects.toThrow(/permission denied/);
      await expect(con('authenticated', persona, 'delete from origen_de_perfil')).rejects.toThrow(/permission denied/);
      await expect(con('authenticated', persona, 'select * from origen_de_perfil')).rejects.toThrow(/permission denied/);
    }
    await expect(con('anon', '', 'select * from origen_de_perfil')).rejects.toThrow(/permission denied/);
  });
});

describe('llegaron_por()', () => {
  it('solo un admin ve los conteos', async () => {
    await expect(con('authenticated', NUEVA, `select * from llegaron_por('tiktok')`)).rejects.toThrow(/Solo un admin/);
    await expect(con('anon', '', `select * from llegaron_por('tiktok')`)).rejects.toThrow(/permission denied/);
  });

  it('cuenta los perfiles de 30 días, los que se sumaron y los que llegaron verificados', async () => {
    expect(await con('authenticated', ADMIN, `select * from llegaron_por('tiktok')`)).toEqual([{ perfiles: 4, se_sumaron: 3, llegaron: 1 }]);
    expect(await con('authenticated', ADMIN, `select * from llegaron_por('instagram')`)).toEqual([{ perfiles: 1, se_sumaron: 1, llegaron: 0 }]);
    expect(await con('authenticated', ADMIN, `select * from llegaron_por('whatsapp')`)).toEqual([{ perfiles: 0, se_sumaron: 0, llegaron: 0 }]);
  });

  it('al borrar la cuenta se va también su origen', async () => {
    await db.query('delete from auth.users where id = $1', [NUEVA]);
    expect((await db.query('select 1 from origen_de_perfil where perfil_id = $1', [NUEVA])).rows).toHaveLength(0);
  });
});

describe('"Recién llegué" (s68-2): llego_de acepta recien_llegue', () => {
  it('se anota y llegaron_por() lo cuenta aparte', async () => {
    await expect(anotar(ADMIN, 'recién llegué')).rejects.toThrow(/check constraint/);
    await expect(anotar(ADMIN, 'Recien_llegue')).rejects.toThrow(/check constraint/);
    await anotar(ADMIN, 'recien_llegue');
    expect(await con('authenticated', ADMIN, `select * from llegaron_por('recien_llegue')`)).toEqual([{ perfiles: 1, se_sumaron: 0, llegaron: 0 }]);
    expect(await con('authenticated', ADMIN, `select * from llegaron_por('tiktok')`)).toEqual([{ perfiles: 3, se_sumaron: 3, llegaron: 1 }]);
  });

  it('queda un solo check con la lista de llego_de: el más nuevo (desde s69-1, el que suma "taller")', async () => {
    const checks = await db.query<{ conname: string }>(`select conname from pg_constraint
      where conrelid = 'public.origen_de_perfil'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%tiktok%'`);
    expect(checks.rows.map((r) => r.conname)).toEqual(['origen_de_perfil_llego_de_con_taller']);
  });
});
