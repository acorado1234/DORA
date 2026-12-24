/**
 * PRUEBA · ¿QUÉ DÍA LES QUEDA? (3/3, s63-3): ligar_votacion y el aviso 'hay_dia' en una base en memoria con todas las
 * migraciones. Solo quien propuso liga, con la votación cerrada, a la hora de una opción y una sola vez. El aviso sale
 * una vez por persona, solo a quienes votaron ese horario, nunca a quien organiza ni entre personas con bloqueo, y
 * espera a que se aprueben las ganas si van a revisión. Votar no apunta: nadie queda inscrito por votar.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ANA, BETO, CARLA, DANI] = [1, 2, 3, 4].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const COMUNIDAD = '00000000-0000-0000-0000-0000000000a1';
const OTRA = '00000000-0000-0000-0000-0000000000a2';

let db: PGlite;
type Fila = Record<string, unknown>;

async function conSesion(persona: string, consulta: string, valores: unknown[] = []): Promise<Fila[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [persona]);
  await db.exec('set role authenticated');
  try {
    return (await db.query<Fila>(consulta, valores)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`);
  }
}

async function comoAntes(consulta: string, valores: unknown[] = []) {
  await db.exec('set session_replication_role = replica');
  await db.query(consulta, valores);
  await db.exec('set session_replication_role = origin');
}

const enHoras = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
const [SABADO, DOMINGO, LUNES] = [enHoras(96), enHoras(120), enHoras(144)];

/** Ana propone; Beto y Carla votan el sábado, Dani el domingo; y se cierra. */
async function votacionCerrada(): Promise<{ votacion: string; opciones: string[] }> {
  const [fila] = await conSesion(ANA, 'select proponer_dias($1, $2, $3::timestamptz[]) as id', [COMUNIDAD, 'Ajedrez en el parque', [SABADO, DOMINGO, LUNES]]);
  const votacion = fila.id as string;
  const opciones = (await db.query<{ id: string }>('select id from votaciones_opciones where votacion_id = $1 order by inicia_en', [votacion])).rows.map((o) => o.id);
  for (const persona of [BETO, CARLA]) await conSesion(persona, 'select votar_dias($1, $2::uuid[])', [votacion, [opciones[0]]]);
  await conSesion(DANI, 'select votar_dias($1, $2::uuid[])', [votacion, [opciones[1]]]);
  await db.query(`update votaciones_dia set cierra_en = now() - interval '1 minute' where id = $1`, [votacion]);
  return { votacion, opciones };
}

let numero = 0;
async function ganas(organiza: string, iniciaEn: string, { comunidad = COMUNIDAD, revision = 'no_requiere' } = {}): Promise<string> {
  const id = `00000000-0000-0000-0000-0000000e${String(++numero).padStart(4, '0')}`;
  await comoAntes(`insert into eventos (id, comunidad_id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, revision)
    values ($1, $2, $3, 'Ajedrez en el parque', 'virtual', $4, $4, 5, $5)`, [id, comunidad, organiza, iniciaEn, revision]);
  return id;
}

const ligar = (persona: string, votacion: string, evento: string) =>
  conSesion(persona, 'select ligar_votacion($1, $2)', [votacion, evento]);
const avisados = async (evento: string) =>
  (await db.query<{ perfil_id: string }>(`select perfil_id from avisos where tipo = 'hay_dia' and evento_id = $1 order by perfil_id`, [evento])).rows.map((a) => a.perfil_id);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto'], [CARLA, 'Carla'], [DANI, 'Dani']]) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, nombre]);
  }
  for (const id of [COMUNIDAD, OTRA]) {
    await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por) values ($1, $2, 'Comunidad', 'abierta', 'arte', $3)`, [id, `c-${id.slice(-2)}`, ANA]);
    for (const persona of [ANA, BETO, CARLA, DANI]) await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [id, persona]);
  }
}, 60_000);

beforeEach(async () => {
  await db.exec(`delete from avisos; delete from bloqueos; delete from votaciones_dia; delete from eventos`);
});

afterAll(async () => {
  await db?.close();
});

describe('ligar_votacion()', () => {
  it('quien propuso liga sus ganas a la hora ganadora y avisa solo a quienes votaron ese horario', async () => {
    const { votacion } = await votacionCerrada();
    const evento = await ganas(ANA, SABADO);
    await ligar(ANA, votacion, evento);
    const [v] = (await db.query<{ evento_id: string }>('select evento_id from votaciones_dia where id = $1', [votacion])).rows;
    expect(v.evento_id).toBe(evento);
    expect(await avisados(evento)).toEqual([BETO, CARLA]);
  });

  it('votar no apunta: nadie queda inscrito por haber votado', async () => {
    const { votacion } = await votacionCerrada();
    const evento = await ganas(ANA, SABADO);
    await ligar(ANA, votacion, evento);
    const { rows } = await db.query('select perfil_id from inscripciones where evento_id = $1', [evento]);
    expect(rows).toEqual([]);
  });

  it('antes de 48 h del cierre, otra persona no puede ligar, aunque haya votado el ganador', async () => {
    const { votacion } = await votacionCerrada();
    const evento = await ganas(BETO, SABADO);
    await expect(ligar(BETO, votacion, evento)).rejects.toThrow('tiene 48 h');
  });

  it('con la votación abierta, no', async () => {
    const { votacion } = await votacionCerrada();
    await db.query(`update votaciones_dia set cierra_en = now() + interval '1 hour' where id = $1`, [votacion]);
    await expect(ligar(ANA, votacion, await ganas(ANA, SABADO))).rejects.toThrow('todavía no cerró');
  });

  it('a otra hora, en otra comunidad, de otra persona o cancelada, no', async () => {
    const { votacion } = await votacionCerrada();
    await expect(ligar(ANA, votacion, await ganas(ANA, enHoras(100)))).rejects.toThrow('no son a la hora');
    await expect(ligar(ANA, votacion, await ganas(ANA, SABADO, { comunidad: OTRA }))).rejects.toThrow('no son a la hora');
    await expect(ligar(ANA, votacion, await ganas(BETO, SABADO))).rejects.toThrow('no son a la hora');
    const cancelada = await ganas(ANA, SABADO);
    await db.query('update eventos set cancelado = true where id = $1', [cancelada]);
    await expect(ligar(ANA, votacion, cancelada)).rejects.toThrow('no son a la hora');
  });

  it('dos veces, no', async () => {
    const { votacion } = await votacionCerrada();
    await ligar(ANA, votacion, await ganas(ANA, SABADO));
    await expect(ligar(ANA, votacion, await ganas(ANA, DOMINGO))).rejects.toThrow('ya se armó');
  });

  it('se puede armar otra opción que no ganó (la de Dani): avisa a quien votó esa', async () => {
    const { votacion } = await votacionCerrada();
    const evento = await ganas(ANA, DOMINGO);
    await ligar(ANA, votacion, evento);
    expect(await avisados(evento)).toEqual([DANI]);
  });

  it('nadie llama ligar_votacion sin sesión ni avisar_hay_dia desde la app', async () => {
    const { votacion } = await votacionCerrada();
    const evento = await ganas(ANA, SABADO);
    await expect(conSesion(BETO, 'select avisar_hay_dia($1)', [evento])).rejects.toThrow();
    await db.exec('set role anon');
    try {
      await expect(db.query('select ligar_votacion($1, $2)', [votacion, evento])).rejects.toThrow();
    } finally {
      await db.exec('reset role');
    }
  });
});

describe('a las 48 h sin armarse (s63-4)', () => {
  const pasaron48h = (votacion: string) =>
    db.query(`update votaciones_dia set cierra_en = now() - interval '48 hours 1 minute' where id = $1`, [votacion]);

  it('quien votó el día ganador la toma y avisa a quienes votaron ese horario, menos a sí misma', async () => {
    const { votacion } = await votacionCerrada();
    await pasaron48h(votacion);
    const evento = await ganas(BETO, SABADO);
    await ligar(BETO, votacion, evento);
    const [v] = (await db.query<{ evento_id: string }>('select evento_id from votaciones_dia where id = $1', [votacion])).rows;
    expect(v.evento_id).toBe(evento);
    expect(await avisados(evento)).toEqual([ANA, CARLA]);
  });

  it('quien votó otro día, no', async () => {
    const { votacion } = await votacionCerrada();
    await pasaron48h(votacion);
    await expect(ligar(DANI, votacion, await ganas(DANI, DOMINGO))).rejects.toThrow('Solo quien propuso');
    await expect(ligar(DANI, votacion, await ganas(DANI, SABADO))).rejects.toThrow('Solo quien propuso');
  });

  it('quien votó el ganador solo a la hora del ganador, no a otra opción', async () => {
    const { votacion } = await votacionCerrada();
    await pasaron48h(votacion);
    await expect(ligar(BETO, votacion, await ganas(BETO, DOMINGO))).rejects.toThrow('no son a la hora');
  });

  it('sigue siendo una sola vez: si ya la tomó alguien, ni quien propuso ni otra persona', async () => {
    const { votacion } = await votacionCerrada();
    await pasaron48h(votacion);
    await ligar(BETO, votacion, await ganas(BETO, SABADO));
    await expect(ligar(CARLA, votacion, await ganas(CARLA, SABADO))).rejects.toThrow('ya se armó');
    await expect(ligar(ANA, votacion, await ganas(ANA, SABADO))).rejects.toThrow('ya se armó');
  });

  it('quien propuso todavía puede armarla después de las 48 h', async () => {
    const { votacion } = await votacionCerrada();
    await pasaron48h(votacion);
    const evento = await ganas(ANA, SABADO);
    await ligar(ANA, votacion, evento);
    expect(await avisados(evento)).toEqual([BETO, CARLA]);
  });

  it('sin ganador (solo votó quien propuso), nadie más la toma', async () => {
    const [fila] = await conSesion(ANA, 'select proponer_dias($1, $2, $3::timestamptz[]) as id', [COMUNIDAD, 'Ajedrez en el parque', [SABADO, DOMINGO]]);
    const votacion = fila.id as string;
    await pasaron48h(votacion);
    await expect(ligar(BETO, votacion, await ganas(BETO, SABADO))).rejects.toThrow('Solo quien propuso');
  });

  it('dia_ganador_de no se llama desde la app', async () => {
    const { votacion } = await votacionCerrada();
    await expect(conSesion(BETO, 'select dia_ganador_de($1)', [votacion])).rejects.toThrow();
  });
});

describe("el aviso 'hay_dia'", () => {
  it('si las ganas van a revisión, espera a que se aprueben y sale una sola vez', async () => {
    const { votacion } = await votacionCerrada();
    const evento = await ganas(ANA, SABADO, { revision: 'pendiente' });
    await ligar(ANA, votacion, evento);
    expect(await avisados(evento)).toEqual([]);
    await db.query(`update eventos set revision = 'aprobada' where id = $1`, [evento]);
    expect(await avisados(evento)).toEqual([BETO, CARLA]);
    await db.query(`update eventos set revision = 'pendiente' where id = $1`, [evento]);
    await db.query(`update eventos set revision = 'aprobada' where id = $1`, [evento]);
    const { rows } = await db.query(`select count(*)::int as n from avisos where tipo = 'hay_dia' and evento_id = $1`, [evento]);
    expect(rows[0]).toEqual({ n: 2 });
  });

  it('rechazadas, no avisa', async () => {
    const { votacion } = await votacionCerrada();
    const evento = await ganas(ANA, SABADO, { revision: 'pendiente' });
    await ligar(ANA, votacion, evento);
    await db.query(`update eventos set revision = 'rechazada' where id = $1`, [evento]);
    expect(await avisados(evento)).toEqual([]);
  });

  it('nunca entre personas con bloqueo, en ninguna dirección', async () => {
    const { votacion } = await votacionCerrada();
    await comoAntes('insert into bloqueos (quien_bloquea, bloqueada) values ($1, $2)', [BETO, ANA]);
    await comoAntes('insert into bloqueos (quien_bloquea, bloqueada) values ($1, $2)', [ANA, CARLA]);
    const evento = await ganas(ANA, SABADO);
    await ligar(ANA, votacion, evento);
    expect(await avisados(evento)).toEqual([]);
  });

  it('quien organiza no se avisa a sí misma (votó todos al proponer)', async () => {
    const { votacion } = await votacionCerrada();
    const evento = await ganas(ANA, SABADO);
    await ligar(ANA, votacion, evento);
    expect(await avisados(evento)).not.toContain(ANA);
  });
});
