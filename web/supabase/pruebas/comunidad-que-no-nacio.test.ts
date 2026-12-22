/**
 * PRUEBA · SOLO UNA COMUNIDAD QUE YA NACIÓ ARMA GANAS, TAMBIÉN DESDE LA BASE (s62-1): quien le hable directo a la
 * base con su sesión no puede armar ganas en una comunidad abierta de menos de 3. Instituciones y ganas sin
 * comunidad quedan igual, y una comunidad que baja de 3 después no pierde sus ganas.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NACE } from '../../src/dominio/catalogos';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-000000000001';
const BETO = '00000000-0000-0000-0000-000000000002';
const CARLA = '00000000-0000-0000-0000-000000000003';
const SOLA = '00000000-0000-0000-0000-0000000000a1';
const DE_DOS = '00000000-0000-0000-0000-0000000000a2';
const DE_TRES = '00000000-0000-0000-0000-0000000000a3';
const COLEGIO = '00000000-0000-0000-0000-0000000000b1';

let db: PGlite;
type Fila = Record<string, unknown>;

/** Corre algo con la sesión de una persona, como quien le habla directo a la base sin pasar por la app. */
async function conSesion(persona: string, consulta: string, valores: unknown[] = []): Promise<Fila[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [persona]);
  await db.exec('set role authenticated');
  try {
    return (await db.query<Fila>(consulta, valores)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`);
  }
}

/** Unas ganas virtuales, sin las otras reglas de fuego (tienen sus propias pruebas). */
const tirarGanas = (persona: string, comunidad: string | null) =>
  conSesion(
    persona,
    `insert into eventos (comunidad_id, titulo, modalidad, minimo, inicia_en, cierra_en)
     values ($1, 'Leamos juntos', 'virtual', 5, now() + interval '3 days', now() + interval '2 days') returning id`,
    [comunidad],
  );

/** Guarda algo sin disparadores ni RLS, para preparar el escenario. */
async function comoAntes(consulta: string, valores: unknown[] = []) {
  await db.exec('set session_replication_role = replica');
  await db.query(consulta, valores);
  await db.exec('set session_replication_role = origin');
}

async function crearComunidad(id: string, tipo: 'abierta' | 'institucion', miembros: string[]) {
  await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por) values ($1, $2, 'Comunidad', $3, 'arte', $4)`, [id, `comunidad-${id.slice(-2)}`, tipo, miembros[0]]);
  for (const persona of miembros) await unir(persona, id);
}
const unir = (persona: string, comunidad: string) => comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [comunidad, persona]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto'], [CARLA, 'Carla']]) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, nombre]);
  }
  await crearComunidad(SOLA, 'abierta', [ANA]);
  await crearComunidad(DE_DOS, 'abierta', [ANA, BETO]);
  await crearComunidad(DE_TRES, 'abierta', [ANA, BETO, CARLA]);
  await crearComunidad(COLEGIO, 'institucion', [ANA]);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('una comunidad abierta que no nació', () => {
  it('la base nace con el mismo número que la app', async () => {
    const { rows } = await db.query<Fila>('select nace_comunidad() as nace');
    expect(rows[0].nace).toBe(NACE);
  });

  it('con 1 miembro no arma ganas y dice cuántas faltan', async () => {
    await expect(tirarGanas(ANA, SOLA)).rejects.toThrow('A esta comunidad le faltan 2 para nacer. Invitá y armamos.');
  });

  it('con 2 miembros tampoco, y lo dice en singular', async () => {
    await expect(tirarGanas(ANA, DE_DOS)).rejects.toThrow('A esta comunidad le falta 1 para nacer. Invitá y armamos.');
  });

  it('no queda nada guardado a medias', async () => {
    const { rows } = await db.query<Fila>('select count(*)::int as n from eventos where comunidad_id in ($1, $2)', [SOLA, DE_DOS]);
    expect(rows[0].n).toBe(0);
  });
});

describe('lo que sigue como estaba', () => {
  it('con 3 miembros se arma', async () => {
    expect(await tirarGanas(ANA, DE_TRES)).toHaveLength(1);
  });

  it('una institución se arma aunque tenga menos de 3', async () => {
    expect(await tirarGanas(ANA, COLEGIO)).toHaveLength(1);
  });

  it('unas ganas sin comunidad se arman', async () => {
    expect(await tirarGanas(BETO, null)).toHaveLength(1);
  });

  it('quien se une y la hace nacer puede armar enseguida', async () => {
    await unir(CARLA, DE_DOS);
    expect(await tirarGanas(CARLA, DE_DOS)).toHaveLength(1);
  });

  it('si la comunidad baja de 3 después, sus ganas siguen y se pueden editar', async () => {
    const [ganas] = await tirarGanas(BETO, DE_TRES);
    await comoAntes('delete from miembros where comunidad_id = $1 and perfil_id <> $2', [DE_TRES, BETO]);
    const editadas = await conSesion(BETO, `update eventos set titulo = 'Leamos poesía' where id = $1 returning titulo`, [ganas.id]);
    expect(editadas).toEqual([{ titulo: 'Leamos poesía' }]);
    await expect(tirarGanas(BETO, DE_TRES)).rejects.toThrow('le faltan 2 para nacer');
  });
});
