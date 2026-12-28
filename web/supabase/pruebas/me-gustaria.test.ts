/**
 * PRUEBA · "ME GUSTARÍA" (s55-1): quereres y quereres_por_zona() en una base en memoria con todas las migraciones.
 * Cada quien marca, ve y quita solo lo suyo; hacia afuera salen números, y solo desde 3 personas 18+.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DIAS_QUE_VALE, MAXIMO_DE_QUERERES, MINIMO_PARA_JUNTAR } from '../../src/dominio/me-gustaria';
import { ZONAS } from '../../src/dominio/zonas';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ANA, BETO, CARLA, DANI, SIN_MAYORIA, SIN_PERFIL] = [1, 2, 3, 4, 5, 6].map((n) => `00000000-0000-0000-0000-00000000000${n}`);

let db: PGlite;

async function con(persona: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${persona ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${persona ?? ''}', false);`);
  try {
    return (await db.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const marcar = (persona: string | null, idea = 'ajedrez', zona = 'Zona 10') =>
  con(persona, 'insert into quereres (idea, zona) values ($1, $2)', [idea, zona]);
const conteo = (persona: string | null, zona = 'Zona 10') => con(persona, 'select * from quereres_por_zona($1)', [zona]);
const envejecer = (persona: string, dias: number) =>
  db.query('update quereres set creado = now() - $2::interval where perfil_id = $1', [persona, `${dias} days`]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  // Hoy ningún perfil existe sin 18+ confirmados; se afloja solo aquí para probar que la base igual lo frena.
  await db.exec('alter table perfiles alter column confirmo_mayoria_en drop not null');
  for (const id of [ANA, BETO, CARLA, DANI, SIN_MAYORIA, SIN_PERFIL]) await db.query('insert into auth.users (id) values ($1)', [id]);
  for (const id of [ANA, BETO, CARLA, DANI, SIN_MAYORIA]) {
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Persona', 'Docente', '{matematica}', $2)`,
      [id, id === SIN_MAYORIA ? null : new Date().toISOString()]);
  }
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from quereres');
});

afterAll(async () => {
  await db?.close();
});

describe('quereres_por_zona()', () => {
  it('con 2 personas no dice nada; con 3 dice 3, y solo en esa zona', async () => {
    expect(MINIMO_PARA_JUNTAR).toBe(3);
    await marcar(ANA);
    await marcar(BETO);
    expect(await conteo(ANA)).toEqual([]);
    await marcar(CARLA);
    expect(await conteo(ANA)).toEqual([{ idea: 'ajedrez', cuantos: 3 }]);
    expect(await conteo(DANI)).toEqual([{ idea: 'ajedrez', cuantos: 3 }]);
    expect(await conteo(ANA, 'Zona 1')).toEqual([]);
  });

  it('la misma persona no cuenta dos veces', async () => {
    await marcar(ANA);
    await marcar(BETO);
    await expect(marcar(ANA)).rejects.toThrow(/duplicate key/);
    await marcar(ANA, 'ajedrez', 'Zona 1');
    expect(await conteo(ANA)).toEqual([]);
  });

  it(`lo de más de ${DIAS_QUE_VALE} días no cuenta`, async () => {
    for (const id of [ANA, BETO, CARLA]) await marcar(id);
    await envejecer(CARLA, DIAS_QUE_VALE - 1);
    expect(await conteo(ANA)).toHaveLength(1);
    await envejecer(CARLA, DIAS_QUE_VALE + 1);
    expect(await conteo(ANA)).toEqual([]);
  });

  it('quien no confirmó 18+ ni cuenta ni ve los conteos; sin cuenta, tampoco', async () => {
    await marcar(ANA);
    await marcar(BETO);
    await db.query(`insert into quereres (perfil_id, idea, zona) values ($1, 'ajedrez', 'Zona 10')`, [SIN_MAYORIA]);
    expect(await conteo(ANA)).toEqual([]);
    await marcar(CARLA);
    expect(await conteo(ANA)).toEqual([{ idea: 'ajedrez', cuantos: 3 }]);
    expect(await conteo(SIN_MAYORIA)).toEqual([]);
    expect(await conteo(SIN_PERFIL)).toEqual([]);
    await expect(conteo(null)).rejects.toThrow(/permission denied/);
  });
});

describe('marcar y quitar', () => {
  it('cada quien ve y quita solo lo suyo', async () => {
    await marcar(ANA);
    await marcar(BETO);
    expect(await con(ANA, 'select perfil_id, idea, zona from quereres')).toEqual([{ perfil_id: ANA, idea: 'ajedrez', zona: 'Zona 10' }]);
    await con(ANA, 'delete from quereres');
    expect(await con(ANA, 'select 1 from quereres')).toEqual([]);
    expect(await con(BETO, 'select idea from quereres')).toEqual([{ idea: 'ajedrez' }]);
  });

  it('sin cuenta no se lee ni se marca nada', async () => {
    await expect(con(null, 'select * from quereres')).rejects.toThrow(/permission denied/);
    await expect(marcar(null)).rejects.toThrow(/permission denied/);
  });

  it('sin 18+ confirmados no se puede marcar', async () => {
    await expect(marcar(SIN_MAYORIA)).rejects.toThrow(/row-level security/);
    await expect(marcar(SIN_PERFIL)).rejects.toThrow(/row-level security/);
  });

  it('nadie marca por otra persona, cambia la fecha ni edita', async () => {
    await expect(con(ANA, `insert into quereres (perfil_id, idea, zona) values ($1, 'ajedrez', 'Zona 10')`, [BETO])).rejects.toThrow(/permission denied/);
    await expect(con(ANA, `insert into quereres (idea, zona, creado) values ('ajedrez', 'Zona 10', now() + interval '1 year')`)).rejects.toThrow(/permission denied/);
    await marcar(ANA);
    await expect(con(ANA, `update quereres set zona = 'Zona 1'`)).rejects.toThrow(/permission denied/);
  });

  it('acepta todas las zonas de la app y nada fuera de la lista; la idea, solo con forma de id', async () => {
    for (const zona of ZONAS) {
      await marcar(ANA, 'ajedrez', zona);
      await con(ANA, 'delete from quereres');
    }
    await expect(marcar(ANA, 'ajedrez', '6a avenida 4-20')).rejects.toThrow(/quereres_zona_valida/);
    await expect(marcar(ANA, 'Llamame al 5555')).rejects.toThrow(/check constraint/);
  });

  it(`hasta ${MAXIMO_DE_QUERERES} por persona; al quitar una o vencerse, hay lugar otra vez`, async () => {
    for (let i = 1; i <= MAXIMO_DE_QUERERES; i++) await marcar(ANA, `idea-${i}`);
    await expect(marcar(ANA, 'idea-11')).rejects.toThrow(`Ya marcaste ${MAXIMO_DE_QUERERES}.`);
    await marcar(BETO, 'idea-11');
    await con(ANA, `delete from quereres where idea = 'idea-1'`);
    await marcar(ANA, 'idea-11');
    await envejecer(ANA, DIAS_QUE_VALE + 1);
    await marcar(ANA, 'idea-11');
    expect(await con(ANA, 'select idea from quereres')).toEqual([{ idea: 'idea-11' }]);
  });

  it('al borrar la cuenta se va también lo que marcó', async () => {
    await marcar(DANI);
    await con(DANI, 'select public.borrar_mi_cuenta()');
    expect((await db.query('select 1 from quereres')).rows).toEqual([]);
  });
});
