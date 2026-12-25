/**
 * PRUEBA · GANAS DEL TALLER (s69-1): talleres, taller_por_codigo(), el origen 'taller' y llegaron_por_taller()
 * en una base en memoria con todas las migraciones. Solo un admin ve y cambia talleres; la página pública solo
 * recibe nombre y ganas; el colegio nunca ve quién fue.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ADMIN, COMUN, NUEVA, SUMADA, LLEGO, VIEJA] = [1, 2, 3, 4, 5, 6].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const [ABIERTAS, PENDIENTES, VENCIDAS] = [1, 2, 3].map((n) => `10000000-0000-0000-0000-00000000000${n}`);

let db: PGlite;

async function con(rol: 'anon' | 'authenticated', persona: string, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${rol}; select set_config('request.jwt.claim.sub', '${persona}', false);`);
  try {
    return (await db.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const crearTaller = (persona: string, codigo: string, evento: string, nombre = 'IA · Colegio de prueba') =>
  con('authenticated', persona, 'insert into talleres (codigo, nombre, evento_id) values ($1, $2, $3) returning id', [codigo, nombre, evento]);
const porCodigo = (rol: 'anon' | 'authenticated', codigo: string) => con(rol, rol === 'anon' ? '' : COMUN, 'select * from taller_por_codigo($1)', [codigo]);
const anotar = (persona: string, origen: string, taller: string | null) =>
  con('authenticated', persona, 'insert into origen_de_perfil (perfil_id, llego_de, taller_id) values ($1, $2, $3)', [persona, origen, taller]);

let TALLER = '';
let APAGADO = '';

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const [i, id] of [ADMIN, COMUN, NUEVA, SUMADA, LLEGO, VIEJA].entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en, creado) values ($1, $2, 'Docente', '{matematica}', now(), now() - $3::interval)`,
      [id, `Persona ${i + 1}`, id === VIEJA ? '2 hours' : '0 hours']);
  }
  await db.query('insert into admins (perfil_id) values ($1)', [ADMIN]);
  const ganas = `insert into eventos (id, titulo, organizador_id, modalidad, minimo, revision, inicia_en, cierra_en)
    values ($1, 'Taller de IA', $2, 'virtual', 5, $3, now() + $4::interval, now() + $4::interval - interval '1 day')`;
  await db.query(ganas, [ABIERTAS, ADMIN, 'no_requiere', '7 days']);
  await db.query(ganas, [PENDIENTES, ADMIN, 'pendiente', '7 days']);
  await db.query(ganas, [VENCIDAS, ADMIN, 'no_requiere', '-1 day']);
  for (const id of [SUMADA, LLEGO]) await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [VENCIDAS, id]);
  await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [VENCIDAS, LLEGO]);
  await db.exec('set session_replication_role = origin');
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('talleres: solo un admin', () => {
  it('admin crea y desactiva', async () => {
    TALLER = String((await crearTaller(ADMIN, 'IA2027', ABIERTAS))[0].id);
    APAGADO = String((await crearTaller(ADMIN, 'APAGA1', ABIERTAS))[0].id);
    await con('authenticated', ADMIN, 'update talleres set activo = false where id = $1', [APAGADO]);
    expect(await con('authenticated', ADMIN, 'select codigo, activo from talleres order by codigo')).toEqual([
      { codigo: 'APAGA1', activo: false }, { codigo: 'IA2027', activo: true },
    ]);
  });

  it('el código es de 6 a 8 mayúsculas o números, y no se repite', async () => {
    for (const codigo of ['ia2027', 'AB12', 'ABC-123']) await expect(crearTaller(ADMIN, codigo, ABIERTAS)).rejects.toThrow(/check constraint/);
    await expect(crearTaller(ADMIN, 'IA2027', ABIERTAS)).rejects.toThrow(/duplicate key/);
  });

  it('alguien común no lee, no crea ni cambia talleres; sin sesión, menos', async () => {
    expect(await con('authenticated', COMUN, 'select * from talleres')).toEqual([]);
    await expect(crearTaller(COMUN, 'OTRO01', ABIERTAS)).rejects.toThrow(/row-level security/);
    expect(await con('authenticated', COMUN, 'update talleres set activo = false returning id')).toEqual([]);
    await expect(con('authenticated', ADMIN, 'update talleres set evento_id = $1', [PENDIENTES])).rejects.toThrow(/permission denied/);
    await expect(con('anon', '', 'select * from talleres')).rejects.toThrow(/permission denied/);
    await expect(con('anon', '', `insert into talleres (codigo, nombre, evento_id) values ('ANON01', 'X X', $1)`, [ABIERTAS])).rejects.toThrow(/permission denied/);
  });
});

describe('taller_por_codigo()', () => {
  it('con taller activo y ganas abiertas da solo nombre y ganas, sin sesión o con ella, en minúsculas también', async () => {
    const esperado = [{ nombre: 'IA · Colegio de prueba', evento_id: ABIERTAS }];
    expect(await porCodigo('anon', 'IA2027')).toEqual(esperado);
    expect(await porCodigo('authenticated', ' ia2027 ')).toEqual(esperado);
  });

  it('nada si está apagado, si el código no existe o si las ganas no están aprobadas o vencieron', async () => {
    expect(await porCodigo('anon', 'APAGA1')).toEqual([]);
    expect(await porCodigo('anon', 'NOHAY1')).toEqual([]);
    await crearTaller(ADMIN, 'PEND01', PENDIENTES);
    await crearTaller(ADMIN, 'VENC01', VENCIDAS);
    expect(await porCodigo('anon', 'PEND01')).toEqual([]);
    expect(await porCodigo('anon', 'VENC01')).toEqual([]);
  });
});

describe("origen 'taller'", () => {
  it('cada quien anota el suyo con un taller activo, en su primera hora', async () => {
    for (const id of [NUEVA, SUMADA, LLEGO]) await anotar(id, 'taller', TALLER);
  });

  it('rechaza taller apagado, taller sin taller_id, taller_id con otro origen, variantes y perfiles viejos', async () => {
    await expect(anotar(COMUN, 'taller', APAGADO)).rejects.toThrow(/row-level security/);
    await expect(anotar(COMUN, 'taller', null)).rejects.toThrow(/row-level security/);
    await expect(anotar(COMUN, 'tiktok', TALLER)).rejects.toThrow(/check constraint|row-level security/);
    await expect(anotar(COMUN, 'Taller', TALLER)).rejects.toThrow(/check constraint|row-level security/);
    await expect(anotar(VIEJA, 'taller', TALLER)).rejects.toThrow(/row-level security/);
  });

  it('los demás orígenes siguen como antes', async () => {
    await anotar(COMUN, 'recien_llegue', null);
  });

  it('queda un solo check de la lista de llego_de', async () => {
    const checks = await db.query<{ conname: string }>(`select conname from pg_constraint
      where conrelid = 'public.origen_de_perfil'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%tiktok%'`);
    expect(checks.rows.map((c) => c.conname)).toEqual(['origen_de_perfil_llego_de_con_taller']);
  });
});

describe('llegaron_por_taller()', () => {
  it('solo un admin ve los conteos', async () => {
    await expect(con('authenticated', COMUN, 'select * from llegaron_por_taller()')).rejects.toThrow(/Solo un admin/);
    await expect(con('anon', '', 'select * from llegaron_por_taller()')).rejects.toThrow(/permission denied/);
  });

  it('por taller: creados, se sumaron y llegaron verificados, con los talleres en cero también', async () => {
    const filas = await con('authenticated', ADMIN, 'select taller_id, perfiles, se_sumaron, llegaron from llegaron_por_taller()');
    expect(filas.find((f) => f.taller_id === TALLER)).toEqual({ taller_id: TALLER, perfiles: 3, se_sumaron: 2, llegaron: 1 });
    expect(filas.find((f) => f.taller_id === APAGADO)).toEqual({ taller_id: APAGADO, perfiles: 0, se_sumaron: 0, llegaron: 0 });
    expect(filas).toHaveLength(4);
  });
});
