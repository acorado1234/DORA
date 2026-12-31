/**
 * PRUEBA · TU SEGUNDA VEZ (1/2, s78-1): ganas_para_tu_segunda_vez en una base en memoria con todas las migraciones.
 * Solo para quien tiene exactamente 1 llegada verificada de hace 3 a 14 días y no está apuntado a nada futuro;
 * devuelve hasta 3 ganas abiertas de su comunidad o interés, con cuántos van y cuántos ya coincidieron con esa
 * persona (null bajo 2), nunca ids de persona. Anon no puede; una comunidad por invitación ajena no aparece.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CONOCIDOS_MINIMOS, GANAS_MAXIMAS } from '../../src/dominio/segunda-vez';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ANA, BETO, CAMI, DANI, EVA] = [1, 2, 3, 4, 5].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const COMUNIDAD = '00000000-0000-0000-0000-0000000000a1';
const POR_INVITACION = '00000000-0000-0000-0000-0000000000a2';
const LUGAR = '00000000-0000-0000-0000-00000000001a';

let db: PGlite;
type Fila = Record<string, unknown>;

async function como(id: string | null, sql: string, params: unknown[] = []): Promise<Fila[]> {
  await db.exec(`set role ${id ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${id ?? ''}', false);`);
  try {
    return (await db.query<Fila>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

async function sinReglas(sql: string, params: unknown[] = []): Promise<Fila[]> {
  await db.exec('set session_replication_role = replica');
  try {
    return (await db.query<Fila>(sql, params)).rows;
  } finally {
    await db.exec('set session_replication_role = origin');
  }
}

/** Un presencial de Beto en el lugar del catálogo, que empieza dentro de `dias` días (negativo = ya pasó). */
async function encuentro(dias: number, apuntadas: string[] = [], comunidad = COMUNIDAD): Promise<string> {
  const [fila] = await sinReglas(
    `insert into eventos (organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id, comunidad_id)
     values ($1, 'Ajedrez en el parque', 'presencial', now() + make_interval(days => $2), now() + make_interval(days => $2 - 2), 5, $3, $4) returning id`,
    [BETO, dias, LUGAR, comunidad],
  );
  for (const persona of apuntadas) await sinReglas('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [fila.id, persona]);
  return fila.id as string;
}

/** El primer encuentro de Ana, hace `dias` días, con llegada verificada de ella y de quienes coincidieron. */
async function primerEncuentro(dias = 5, coincidieron = [CAMI, DANI, EVA]): Promise<string> {
  const id = await encuentro(-dias);
  for (const persona of [ANA, ...coincidieron]) {
    await sinReglas('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [id, persona]);
  }
  return id;
}

const pedir = (id: string | null = ANA) => como(id, 'select * from ganas_para_tu_segunda_vez()');

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto'], [CAMI, 'Cami'], [DANI, 'Dani'], [EVA, 'Eva']]) {
    await sinReglas('insert into auth.users (id) values ($1)', [id]);
    await sinReglas(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, nombre]);
  }
  await sinReglas(`insert into lugares (id, nombre, tipo, direccion) values ($1, 'Biblioteca Central', 'biblioteca', '6a avenida 10-20, zona 1')`, [LUGAR]);
  await sinReglas(`insert into comunidades (id, slug, nombre, tipo, area, creada_por) values ($1, 'c-a1', 'Ajedrez', 'abierta', 'arte', $2)`, [COMUNIDAD, BETO]);
  await sinReglas(`insert into comunidades (id, slug, nombre, tipo, area, creada_por, forma_de_entrar) values ($1, 'c-a2', 'Ajedrez entre amigos', 'abierta', 'arte', $2, 'invitacion')`, [POR_INVITACION, BETO]);
  for (const persona of [ANA, BETO, CAMI, DANI, EVA]) await sinReglas('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [COMUNIDAD, persona]);
  for (const persona of [BETO, DANI, EVA]) await sinReglas('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [POR_INVITACION, persona]);
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from llegadas; delete from inscripciones; delete from eventos');
});

afterAll(async () => {
  await db?.close();
});

describe('tu segunda vez · a quién le sale', () => {
  it('con 2 llegadas verificadas ya no es su segunda vez: vacío', async () => {
    await primerEncuentro(5);
    await primerEncuentro(9);
    await encuentro(4, [CAMI, DANI]);
    expect(await pedir()).toEqual([]);
  });

  it('si ya está apuntada a unas ganas futuras: vacío', async () => {
    await primerEncuentro();
    await encuentro(4, [CAMI, DANI]);
    await encuentro(6, [ANA]);
    expect(await pedir()).toEqual([]);
  });

  it('con el primer encuentro de hace 1 día o de hace 20, vacío', async () => {
    await primerEncuentro(1);
    await encuentro(4, [CAMI, DANI]);
    expect(await pedir()).toEqual([]);
    await db.exec('delete from llegadas; delete from inscripciones; delete from eventos');
    await primerEncuentro(20);
    await encuentro(4, [CAMI, DANI]);
    expect(await pedir()).toEqual([]);
  });

  it('anon no puede llamarla', async () => {
    await expect(pedir(null)).rejects.toThrow();
  });
});

describe('tu segunda vez · qué devuelve', () => {
  it(`con ${CONOCIDOS_MINIMOS} conocidos da la cifra y va primero; con 1, null`, async () => {
    await primerEncuentro();
    const conUno = await encuentro(3, [CAMI]);
    const conDos = await encuentro(6, [CAMI, DANI, BETO]);
    const filas = await pedir();
    expect(filas.map((f) => [f.evento_id, f.apuntados, f.conocidos])).toEqual([[conDos, 3, 2], [conUno, 1, null]]);
    expect(filas[0]).toMatchObject({ titulo: 'Ajedrez en el parque', lugar: 'Biblioteca Central' });
    expect(Object.keys(filas[0]).sort()).toEqual(['apuntados', 'conocidos', 'evento_id', 'inicia_en', 'lugar', 'titulo']);
  });

  it(`nunca más de ${GANAS_MAXIMAS}, y ni canceladas ni ya cerradas`, async () => {
    await primerEncuentro();
    for (const dias of [3, 4, 5, 6]) await encuentro(dias);
    const cancelada = await encuentro(7, [CAMI, DANI]);
    await sinReglas('update eventos set cancelado = true where id = $1', [cancelada]);
    const cerrada = await encuentro(1, [CAMI, DANI]);
    const filas = await pedir();
    expect(filas).toHaveLength(GANAS_MAXIMAS);
    expect(filas.map((f) => f.evento_id)).not.toContain(cancelada);
    expect(filas.map((f) => f.evento_id)).not.toContain(cerrada);
  });

  it('no devuelve ganas de una comunidad por invitación de la que no es miembro', async () => {
    await primerEncuentro();
    const ajena = await encuentro(4, [DANI, EVA], POR_INVITACION);
    expect((await pedir()).map((f) => f.evento_id)).not.toContain(ajena);
  });
});
