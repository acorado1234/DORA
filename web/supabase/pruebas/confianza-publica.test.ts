/**
 * PRUEBA · QUIÉN ARMA ESTO (s57-1): confianza_publica_ganas() sin cuenta, en una base en memoria con todas las migraciones.
 * Dice si una persona revisó el encuentro y cuánta gente llegó antes con quien lo arma; nunca quién es.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ORGANIZA = '00000000-0000-0000-0000-000000000001';
const [ANA, BETO, CARLA, DIEGO] = [2, 3, 4, 5].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const RECIEN_LLEGADA = '00000000-0000-0000-0000-000000000006';
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const COLEGIO = '10000000-0000-0000-0000-000000000003';
const SIN_HISTORIA = { encuentros: null, llegaron: null };

let db: PGlite;

/** Unas ganas presenciales de 1 hora de la misma persona; sin pasar por los triggers. */
async function ganas(empieza: string, extra: Record<string, unknown> = {}): Promise<string> {
  const fila = { titulo: 'Fútbol', organizador_id: ORGANIZA, modalidad: 'presencial', lugar_id: CAFE, minimo: 5, duracion_min: 60, ...extra };
  const columnas = Object.keys(fila);
  const { rows: [{ id }] } = await db.query<{ id: string }>(
    `insert into eventos (${columnas.join(', ')}, inicia_en, cierra_en)
     values (${columnas.map((_, i) => `$${i + 1}`).join(', ')}, now() + '${empieza}'::interval, now() + '${empieza}'::interval - interval '1 day') returning id`,
    Object.values(fila),
  );
  return id;
}

const queVienen = (extra?: Record<string, unknown>) => ganas('2 days', extra);

/** Un encuentro que ya pasó, con estas llegadas verificadas. */
async function pasado(llegaron: string[], extra?: Record<string, unknown>, empezo = '-1 day'): Promise<string> {
  const id = await ganas(empezo, extra);
  for (const perfil of llegaron) await llego(id, perfil, true);
  return id;
}

const llego = (evento: string, perfil: string, verificada: boolean) =>
  db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, $3)', [evento, perfil, verificada]);

async function sinCuenta(consulta: string, valores: unknown[] = []): Promise<Record<string, unknown>[]> {
  await db.exec('set role anon');
  try {
    return (await db.query<Record<string, unknown>>(consulta, valores)).rows;
  } finally {
    await db.exec('reset role');
  }
}

const confianza = async (id: string) => (await sinCuenta('select * from confianza_publica_ganas($1)', [id]))[0];

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const id of [ORGANIZA, ANA, BETO, CARLA, DIEGO, RECIEN_LLEGADA]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(
      `insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en, creado) values ($1, 'Persona', 'Docente', '{matematica}', now(), now() - $2::interval)`,
      [id, id === RECIEN_LLEGADA ? '5 days' : '30 days'],
    );
  }
  await db.query(`insert into lugares (id, nombre, tipo, direccion, zona, estado, activo) values ($1, 'Café de prueba', 'cafe', '4a avenida', 'Zona 4', 'aprobado', true)`, [CAFE]);
  await db.query(`insert into comunidades (id, slug, nombre, tipo, creada_por) values ($1, 'colegio', 'Colegio', 'institucion', $2)`, [COLEGIO, ORGANIZA]);
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from llegadas; delete from eventos;');
});

afterAll(async () => {
  await db?.close();
});

describe('en qué confianza se apoyan unas ganas, sin cuenta', () => {
  it('el primer presencial, aprobado y sin historia: solo dice que lo revisó una persona', async () => {
    expect(await confianza(await queVienen({ revision: 'aprobada' }))).toEqual({ revisado_este: true, ...SIN_HISTORIA });
  });

  it('solo dice "revisado" si es presencial y alguien lo aprobó', async () => {
    expect(await confianza(await queVienen({ revision: 'no_requiere' }))).toMatchObject({ revisado_este: false });
    expect(await confianza(await queVienen({ revision: 'aprobada', modalidad: 'virtual', lugar_id: null }))).toMatchObject({ revisado_este: false });
  });

  it('con un encuentro pasado de 3 llegadas, cuenta 1 encuentro y 3 personas', async () => {
    await pasado([ANA, BETO, CARLA]);
    expect(await confianza(await queVienen())).toEqual({ revisado_este: false, encuentros: 1, llegaron: 3 });
  });

  it('con 2 llegadas no dice ningún número', async () => {
    await pasado([ANA, BETO]);
    expect(await confianza(await queVienen())).toMatchObject(SIN_HISTORIA);
  });

  it('no suman quien organiza, una llegada sin verificar ni una cuenta de 5 días', async () => {
    const id = await pasado([ANA, BETO, ORGANIZA, RECIEN_LLEGADA]);
    await llego(id, CARLA, false);
    expect(await confianza(await queVienen())).toMatchObject(SIN_HISTORIA);
    await llego(id, DIEGO, true);
    expect(await confianza(await queVienen())).toMatchObject({ encuentros: 1, llegaron: 3 });
  });

  it('la misma persona en dos encuentros cuenta una vez, y uno de 2 llegadas no suma a nadie', async () => {
    await pasado([ANA, BETO, CARLA]);
    await pasado([ANA, BETO, CARLA], {}, '-8 days');
    await pasado([ANA, DIEGO], {}, '-15 days');
    expect(await confianza(await queVienen())).toMatchObject({ encuentros: 2, llegaron: 3 });
  });

  it('la historia no incluye lo cancelado, lo que sigue pasando, lo de un colegio, lo de estudiantes ni lo de otra persona', async () => {
    const todos = [ANA, BETO, CARLA];
    await pasado(todos, { cancelado: true });
    await pasado(todos, {}, '-30 minutes');
    await pasado(todos, { comunidad_id: COLEGIO });
    await pasado(todos, { comunidad_id: COLEGIO, publico: 'estudiantes' });
    await pasado([BETO, CARLA, DIEGO], { organizador_id: ANA });
    expect(await confianza(await queVienen())).toMatchObject(SIN_HISTORIA);
  });

  it('no responde por ganas canceladas, sin aprobar, de estudiantes, de un colegio, que ya pasaron o que no existen', async () => {
    const ocultas = [
      { cancelado: true }, { revision: 'pendiente' }, { revision: 'rechazada' },
      { comunidad_id: COLEGIO }, { comunidad_id: COLEGIO, publico: 'estudiantes' },
    ];
    for (const extra of ocultas) expect(await confianza(await queVienen(extra)), JSON.stringify(extra)).toBeUndefined();
    expect(await confianza(await pasado([ANA, BETO, CARLA]))).toBeUndefined();
    expect(await confianza('00000000-0000-0000-0000-000000000099')).toBeUndefined();
  });

  it('la respuesta no trae nombre ni id de nadie, y las tablas siguen cerradas', async () => {
    await pasado([ANA, BETO, CARLA]);
    expect(Object.keys(await confianza(await queVienen())).sort()).toEqual(['encuentros', 'llegaron', 'revisado_este']);
    await expect(sinCuenta('select * from llegadas')).rejects.toThrow(/permission denied/);
  });
});
