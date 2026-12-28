/**
 * PRUEBA · ¿QUÉ DÍA LES QUEDA? (s63-1): proponer_dias, votar_dias y dias_de en una base en memoria con todas las
 * migraciones. Solo miembros 18+ de una comunidad abierta ya nacida proponen, votan y leen; hacia afuera salen
 * conteos, nunca quién votó qué. Votar no apunta a nadie.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  DIAS_MAXIMOS_DE_VOTACION,
  HORAS_DE_CIERRE_ANTES_DEL_PRIMER_HORARIO,
  HORAS_MINIMAS_AL_PRIMER_HORARIO,
  MAXIMO_DE_VOTACIONES_ABIERTAS,
  OPCIONES_DE_DIA,
} from '../../src/dominio/que-dia';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ANA, BETO, CARLA, DANI, MENOR] = [1, 2, 3, 4, 5].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const COMUNIDAD = '00000000-0000-0000-0000-0000000000a1';
const SIN_NACER = '00000000-0000-0000-0000-0000000000a2';
const COLEGIO = '00000000-0000-0000-0000-0000000000b1';

let db: PGlite;
type Fila = Record<string, unknown>;

/** Corre algo con la sesión de una persona, como quien le habla directo a la base sin pasar por la app. */
async function conSesion(persona: string | null, consulta: string, valores: unknown[] = []): Promise<Fila[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [persona ?? '']);
  await db.exec(`set role ${persona ? 'authenticated' : 'anon'}`);
  try {
    return (await db.query<Fila>(consulta, valores)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`);
  }
}

/** Guarda algo sin disparadores ni RLS, para preparar el escenario. */
async function comoAntes(consulta: string, valores: unknown[] = []) {
  await db.exec('set session_replication_role = replica');
  await db.query(consulta, valores);
  await db.exec('set session_replication_role = origin');
}

const enHoras = (...horas: number[]) => horas.map((h) => new Date(Date.now() + h * 3_600_000).toISOString());

async function proponer(persona: string | null, horarios = enHoras(96, 120, 144), comunidad = COMUNIDAD, titulo = 'Ajedrez en el parque') {
  const [fila] = await conSesion(persona, 'select proponer_dias($1, $2, $3::timestamptz[]) as id', [comunidad, titulo, horarios]);
  return fila.id as string;
}
const votar = (persona: string, votacion: string, opciones: string[]) =>
  conSesion(persona, 'select votar_dias($1, $2::uuid[])', [votacion, opciones]);
const dias = (persona: string | null, comunidad = COMUNIDAD) =>
  conSesion(persona, 'select * from dias_de($1)', [comunidad]);
const opcionesDe = async (votacion: string) =>
  (await db.query<{ id: string }>('select id from votaciones_opciones where votacion_id = $1 order by inicia_en', [votacion])).rows.map((o) => o.id);
const cerrar = (votacion: string) => db.query(`update votaciones_dia set cierra_en = now() - interval '1 minute' where id = $1`, [votacion]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  // Hoy ningún perfil existe sin 18+ confirmados; se afloja solo aquí para probar que la base igual lo frena.
  await db.exec('alter table perfiles alter column confirmo_mayoria_en drop not null');
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto'], [CARLA, 'Carla'], [DANI, 'Dani'], [MENOR, 'Menor']]) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', $3)`,
      [id, nombre, id === MENOR ? null : new Date().toISOString()]);
  }
  for (const [id, tipo] of [[COMUNIDAD, 'abierta'], [SIN_NACER, 'abierta'], [COLEGIO, 'institucion']]) {
    await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por) values ($1, $2, 'Comunidad', $3, 'arte', $4)`, [id, `c-${id.slice(-2)}`, tipo, ANA]);
  }
  for (const persona of [ANA, BETO, CARLA, MENOR]) await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [COMUNIDAD, persona]);
  for (const persona of [ANA, BETO]) await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [SIN_NACER, persona]);
  for (const persona of [ANA, BETO, CARLA]) await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [COLEGIO, persona]);
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from votaciones_dia');
});

afterAll(async () => {
  await db?.close();
});

describe('proponer_dias()', () => {
  it('un miembro 18+ propone 2 o 3 horarios y queda votando todos', async () => {
    expect(OPCIONES_DE_DIA).toEqual({ minimo: 2, maximo: 3 });
    const id = await proponer(ANA);
    const filas = await dias(ANA);
    expect(filas).toHaveLength(3);
    expect(filas.every((f) => f.votacion_id === id && f.cuantos === 1 && f.mia === true && f.propuse === true && f.votaron_otros === false)).toBe(true);
    await proponer(BETO, enHoras(100, 130));
  });

  it(`cierra a los ${DIAS_MAXIMOS_DE_VOTACION} días, o ${HORAS_DE_CIERRE_ANTES_DEL_PRIMER_HORARIO} h antes del primer horario si eso pasa antes`, async () => {
    const primeroCerca = HORAS_MINIMAS_AL_PRIMER_HORARIO + 8;
    const lejos = await proponer(ANA, enHoras(24 * 10, 24 * 12));
    const cerca = await proponer(BETO, enHoras(primeroCerca, primeroCerca + 10));
    const { rows } = await db.query<{ id: string; horas: number }>(
      `select id, round(extract(epoch from cierra_en - creado) / 3600)::int as horas from votaciones_dia`);
    expect(Object.fromEntries(rows.map((r) => [r.id, r.horas]))).toEqual({
      [lejos]: DIAS_MAXIMOS_DE_VOTACION * 24,
      [cerca]: primeroCerca - HORAS_DE_CIERRE_ANTES_DEL_PRIMER_HORARIO,
    });
  });

  it('1 o 4 horarios, o repetidos, fallan', async () => {
    await expect(proponer(ANA, enHoras(96))).rejects.toThrow(/2 o 3 horarios distintos/);
    await expect(proponer(ANA, enHoras(96, 100, 110, 120))).rejects.toThrow(/2 o 3 horarios distintos/);
    const [mismo] = enHoras(96);
    await expect(proponer(ANA, [mismo, mismo])).rejects.toThrow(/2 o 3 horarios distintos/);
  });

  it(`el primer horario a ${HORAS_MINIMAS_AL_PRIMER_HORARIO - 1} h falla; a ${HORAS_MINIMAS_AL_PRIMER_HORARIO + 1} h pasa`, async () => {
    const despues = HORAS_MINIMAS_AL_PRIMER_HORARIO + 48;
    await expect(proponer(ANA, enHoras(HORAS_MINIMAS_AL_PRIMER_HORARIO - 1, despues)))
      .rejects.toThrow(`${HORAS_MINIMAS_AL_PRIMER_HORARIO / 24} días o más`);
    await proponer(ANA, enHoras(HORAS_MINIMAS_AL_PRIMER_HORARIO + 1, despues));
  });

  it(`la votación abierta número ${MAXIMO_DE_VOTACIONES_ABIERTAS + 1} de la misma persona falla`, async () => {
    const primera = await proponer(ANA);
    for (let i = 1; i < MAXIMO_DE_VOTACIONES_ABIERTAS; i++) await proponer(ANA);
    await expect(proponer(ANA)).rejects.toThrow(`${MAXIMO_DE_VOTACIONES_ABIERTAS} votaciones abiertas`);
    await cerrar(primera);
    await proponer(ANA);
  });

  it('quien no es miembro, un menor de 18 o alguien sin sesión no propone', async () => {
    await expect(proponer(DANI)).rejects.toThrow(/uníte a la comunidad/);
    await expect(proponer(MENOR)).rejects.toThrow(/18 o más/);
    await expect(proponer(null)).rejects.toThrow(/permission denied/);
  });

  it('en una comunidad que no nació o en una institución falla', async () => {
    await expect(proponer(ANA, undefined, SIN_NACER)).rejects.toThrow(/todavía no nació/);
    await expect(proponer(ANA, undefined, COLEGIO)).rejects.toThrow(/comunidad abierta/);
  });

  it('el título no deja pasar números ni chats', async () => {
    await proponer(ANA, undefined, COMUNIDAD, 'Ajedrez, escribime al 5555 1234');
    const [fila] = await dias(ANA);
    expect(fila.titulo).not.toMatch(/5555/);
    await expect(proponer(ANA, undefined, COMUNIDAD, 'Ajedrez chat.whatsapp.com/abc')).rejects.toThrow();
  });
});

describe('votar_dias() y dias_de()', () => {
  it('cada quien ve cuántos y lo suyo marcado; votar dos veces no duplica y vacío quita', async () => {
    const id = await proponer(ANA);
    const [sabado, domingo] = await opcionesDe(id);
    await votar(BETO, id, [sabado]);
    await votar(BETO, id, [sabado, sabado]);
    await votar(CARLA, id, [sabado, domingo]);
    const deBeto = await dias(BETO);
    expect(deBeto.map((f) => [f.cuantos, f.mia, f.propuse, f.votaron_otros])).toEqual([
      [3, true, false, true], [2, false, false, true], [1, false, false, true],
    ]);
    await votar(CARLA, id, []);
    expect((await dias(CARLA)).map((f) => [f.cuantos, f.mia])).toEqual([[2, false], [1, false], [1, false]]);
  });

  it('quien no es miembro, un menor o alguien sin sesión no vota ni lee', async () => {
    const id = await proponer(ANA);
    const [sabado] = await opcionesDe(id);
    await expect(votar(DANI, id, [sabado])).rejects.toThrow(/no sos parte/);
    await expect(votar(MENOR, id, [sabado])).rejects.toThrow(/no sos parte/);
    expect(await dias(DANI)).toEqual([]);
    expect(await dias(MENOR)).toEqual([]);
    await expect(dias(null)).rejects.toThrow(/permission denied/);
    expect(await conSesion(DANI, 'select id from votaciones_dia')).toEqual([]);
    expect(await conSesion(DANI, 'select id from votaciones_opciones')).toEqual([]);
  });

  it('con el plazo vencido no se vota', async () => {
    const id = await proponer(ANA);
    const [sabado] = await opcionesDe(id);
    await cerrar(id);
    await expect(votar(BETO, id, [sabado])).rejects.toThrow(/ya cerró/);
  });

  it('un horario de otra votación no se cuela', async () => {
    const una = await proponer(ANA);
    const otra = await proponer(BETO);
    const [deOtra] = await opcionesDe(otra);
    await expect(votar(CARLA, una, [deOtra])).rejects.toThrow(/no es de esta votación/);
  });

  it('nadie puede leer quién votó qué, ni quién propuso', async () => {
    const id = await proponer(ANA);
    await votar(BETO, id, await opcionesDe(id));
    await expect(conSesion(BETO, 'select * from votaciones_votos')).rejects.toThrow(/permission denied/);
    await expect(conSesion(ANA, 'select perfil_id from votaciones_votos')).rejects.toThrow(/permission denied/);
    await expect(conSesion(BETO, 'select propuso_id from votaciones_dia')).rejects.toThrow(/permission denied/);
    await expect(conSesion(BETO, `insert into votaciones_votos (opcion_id, perfil_id) values ($1, $2)`, [(await opcionesDe(id))[0], BETO]))
      .rejects.toThrow(/permission denied/);
  });

  it('votar no apunta a nadie a ninguna ganas', async () => {
    const id = await proponer(ANA);
    await votar(BETO, id, await opcionesDe(id));
    const { rows } = await db.query<{ n: number }>('select count(*)::int as n from inscripciones');
    expect(rows[0].n).toBe(0);
  });

  it('borrar la cuenta se lleva sus votos y la votación sigue', async () => {
    await comoAntes('insert into auth.users (id) values ($1)', ['00000000-0000-0000-0000-000000000009']);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Eva', 'Docente', '{arte}', now())`, ['00000000-0000-0000-0000-000000000009']);
    await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [COMUNIDAD, '00000000-0000-0000-0000-000000000009']);
    const id = await proponer(ANA);
    const [sabado] = await opcionesDe(id);
    await votar('00000000-0000-0000-0000-000000000009', id, [sabado]);
    expect((await dias(BETO))[0].cuantos).toBe(2);
    await db.query('delete from perfiles where id = $1', ['00000000-0000-0000-0000-000000000009']);
    const filas = await dias(BETO);
    expect(filas).toHaveLength(3);
    expect(filas[0]).toMatchObject({ cuantos: 1, votaron_otros: false });
  });
});
