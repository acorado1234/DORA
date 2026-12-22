/**
 * PRUEBA · YO LO LLEVO (s43-1): la tabla eventos_hace_falta y sus dos funciones en una base en memoria
 * con todas las migraciones. Uno organiza y pide un balón; Dos y Tres van; Cuatro no va.
 * Solo Uno pone la cosa, solo quien va la ve y la toma una sola persona; "Ya no voy" la suelta.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const UNO = '00000000-0000-0000-0000-000000000001';
const DOS = '00000000-0000-0000-0000-000000000002';
const TRES = '00000000-0000-0000-0000-000000000003';
const CUATRO = '00000000-0000-0000-0000-000000000004';
const FUTBOL = '10000000-0000-0000-0000-000000000001';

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

type Fila = { cosa: string; lleva_id: string | null };
const loQueVe = (id: string | null) => como<Fila>(id, 'select cosa, lleva_id from eventos_hace_falta where evento_id = $1', [FUTBOL]);
const pedir = (id: string, cosa: string) => como(id, 'insert into eventos_hace_falta (evento_id, cosa) values ($1, $2)', [FUTBOL, cosa]);
const cambiar = (id: string, cosa: string) => como(id, 'update eventos_hace_falta set cosa = $2 where evento_id = $1', [FUTBOL, cosa]);
const llevar = (id: string) => como(id, 'select public.llevar_lo_que_hace_falta($1)', [FUTBOL]);
const soltar = (id: string) => como(id, 'select public.soltar_lo_que_hace_falta($1)', [FUTBOL]);
const quienLaLleva = async () => (await db.query<Fila>('select lleva_id from eventos_hace_falta where evento_id = $1', [FUTBOL])).rows[0]?.lleva_id ?? null;

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre] of [[UNO, 'Uno'], [DOS, 'Dos'], [TRES, 'Tres'], [CUATRO, 'Cuatro']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, nombre]);
  }
  await db.query(
    `insert into eventos (id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo) values ($1, $2, 'Fútbol del sábado', 'virtual', now() + interval '3 days', now() + interval '3 days', 5)`,
    [FUTBOL, UNO],
  );
  for (const perfil of [UNO, DOS, TRES]) {
    await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [FUTBOL, perfil]);
  }
  await db.exec(`set session_replication_role = origin;`);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('qué hace falta: solo quien organiza lo pone', () => {
  it('Dos (va, pero no organiza) no puede pedir nada', async () => {
    await expect(pedir(DOS, 'balón')).rejects.toThrow(/row-level security/);
  });

  it('la base rechaza números, enlaces y más de 24 letras', async () => {
    for (const cosa of ['5 balones', 'wa.me/50255555555', 'ver www.algo', 'algo@correo', 'una cosa larguísima que no cabe', '   ']) {
      await expect(pedir(UNO, cosa)).rejects.toThrow(/check|nadie ve tu número/);
    }
  });

  it('Uno pide un balón', async () => {
    await pedir(UNO, 'balón');
    expect(await loQueVe(UNO)).toEqual([{ cosa: 'balón', lleva_id: null }]);
  });

  it('Dos no puede cambiar la cosa ni borrarla', async () => {
    await cambiar(DOS, 'tablero');
    await como(DOS, 'delete from eventos_hace_falta where evento_id = $1', [FUTBOL]);
    expect(await loQueVe(UNO)).toEqual([{ cosa: 'balón', lleva_id: null }]);
  });

  it('nadie escribe quién la lleva a mano, ni quien organiza', async () => {
    await expect(como(UNO, 'update eventos_hace_falta set lleva_id = $2 where evento_id = $1', [FUTBOL, UNO])).rejects.toThrow(/permission denied/);
  });
});

describe('quién la ve', () => {
  it('quien va la ve; Cuatro (no va) no ve nada', async () => {
    expect(await loQueVe(TRES)).toEqual([{ cosa: 'balón', lleva_id: null }]);
    expect(await loQueVe(CUATRO)).toEqual([]);
  });

  it('sin sesión no se lee la tabla ni se llaman las funciones', async () => {
    await expect(loQueVe(null)).rejects.toThrow(/permission denied/);
    await expect(como(null, 'select public.llevar_lo_que_hace_falta($1)', [FUTBOL])).rejects.toThrow(/permission denied/);
  });

  it('la vista pública de las ganas no la trae', async () => {
    const columnas = await db.query<{ column_name: string }>(
      `select column_name from information_schema.columns where table_name in ('eventos', 'eventos_resumen') and column_name ~ '(falta|lleva)'`,
    );
    expect(columnas.rows).toEqual([]);
  });
});

describe('Yo lo llevo', () => {
  it('Cuatro no puede tomarla si no va', async () => {
    await expect(llevar(CUATRO)).rejects.toThrow(/Sumate a las ganas/);
  });

  it('Dos la toma; Tres recibe un mensaje amable', async () => {
    await llevar(DOS);
    expect(await quienLaLleva()).toBe(DOS);
    await expect(llevar(TRES)).rejects.toThrow(/Ya lo lleva alguien más/);
  });

  it('Tres no puede soltar lo que lleva Dos', async () => {
    await soltar(TRES);
    expect(await quienLaLleva()).toBe(DOS);
  });

  it('Dos la suelta y Tres la toma', async () => {
    await soltar(DOS);
    expect(await quienLaLleva()).toBeNull();
    await llevar(TRES);
    expect(await quienLaLleva()).toBe(TRES);
  });

  it('si Uno cambia la cosa, queda libre otra vez', async () => {
    await cambiar(UNO, 'conos');
    expect(await loQueVe(UNO)).toEqual([{ cosa: 'conos', lleva_id: null }]);
  });

  it('"Ya no voy" suelta lo que llevaba', async () => {
    await llevar(TRES);
    await como(TRES, 'delete from inscripciones where evento_id = $1 and perfil_id = $2', [FUTBOL, TRES]);
    expect(await quienLaLleva()).toBeNull();
    expect(await loQueVe(TRES)).toEqual([]);
  });

  it('si Uno la quita, ya no hay nada que llevar', async () => {
    await como(UNO, 'delete from eventos_hace_falta where evento_id = $1', [FUTBOL]);
    await expect(llevar(DOS)).rejects.toThrow(/ya no piden nada/);
  });
});
