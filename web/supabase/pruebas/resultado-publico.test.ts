/**
 * PRUEBA · ¿SE ARMÓ? (t04): resultado_publico_ganas() sin cuenta, en una base en memoria con todas las migraciones.
 * Unas ganas de adultos que ya terminaron cuentan el resultado con números; nunca personas, hora ni lugar exacto.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONAS = [1, 2, 3, 4, 5, 6].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const COLEGIO = '10000000-0000-0000-0000-000000000003';

let db: PGlite;

type Pasadas = { sumados?: number; llegaron?: number; sinVerificar?: number; empezo?: string; extra?: Record<string, unknown> };

/** Unas ganas presenciales de 5 y de 1 hora, que empezaron hace 1 día; sin pasar por los triggers. */
async function pasadas({ sumados = 0, llegaron = 0, sinVerificar = 0, empezo = '1 day', extra = {} }: Pasadas): Promise<string> {
  const fila = { titulo: 'Fútbol', organizador_id: PERSONAS[0], modalidad: 'presencial', lugar_id: CAFE, minimo: 5, duracion_min: 60, ...extra };
  const columnas = Object.keys(fila);
  const { rows: [{ id }] } = await db.query<{ id: string }>(
    `insert into eventos (${columnas.join(', ')}, inicia_en, cierra_en)
     values (${columnas.map((_, i) => `$${i + 1}`).join(', ')}, now() - '${empezo}'::interval, now() - '${empezo}'::interval - interval '1 day') returning id`,
    Object.values(fila),
  );
  for (const perfil of PERSONAS.slice(0, sumados)) await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [id, perfil]);
  for (const [i, perfil] of PERSONAS.slice(0, llegaron + sinVerificar).entries()) {
    await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, $3)', [id, perfil, i < llegaron]);
  }
  return id;
}

async function sinCuenta(consulta: string, valores: unknown[] = []): Promise<Record<string, unknown>[]> {
  await db.exec('set role anon');
  try {
    return (await db.query<Record<string, unknown>>(consulta, valores)).rows;
  } finally {
    await db.exec('reset role');
  }
}

const resultado = async (id: string) => (await sinCuenta('select * from resultado_publico_ganas($1)', [id]))[0];

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const [i, id] of PERSONAS.entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, `Persona ${i + 1}`]);
  }
  await db.query(`insert into lugares (id, nombre, tipo, direccion, zona, estado, activo) values ($1, 'Café de prueba', 'cafe', '4a avenida', 'Zona 4', 'aprobado', true)`, [CAFE]);
  await db.query(`insert into comunidades (id, slug, nombre, tipo, creada_por) values ($1, 'colegio', 'Colegio', 'institucion', $2)`, [COLEGIO, PERSONAS[0]]);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

/** En orden: las primeras pruebas no dejan 2 personas con llegada verificada, para que el mínimo siga siendo 5. */
describe('el resultado de unas ganas pasadas, sin cuenta', () => {
  it('con menos del mínimo no se armó, y se sabe cuántos faltaron', async () => {
    expect(await resultado(await pasadas({ sumados: 2 }))).toMatchObject({ se_armo: false, minimo: 5, sumados: 2, llegaron: null });
  });

  it('una llegada sin verificar no cuenta', async () => {
    expect(await resultado(await pasadas({ sumados: 5, sinVerificar: 5 }))).toMatchObject({ se_armo: true, llegaron: null });
  });

  it('con 5 llegadas verificadas se armó y llegaron 5', async () => {
    expect(await resultado(await pasadas({ sumados: 6, llegaron: 5, sinVerificar: 1 }))).toMatchObject({ se_armo: true, sumados: 6, llegaron: 5 });
  });

  it('con 1 o 2 llegadas verificadas no dice el número', async () => {
    expect(await resultado(await pasadas({ sumados: 5, llegaron: 2 }))).toMatchObject({ se_armo: true, llegaron: null });
  });

  it('coincidir después no cambia el pasado: sin aviso "se armó", 3 de 5 sigue siendo que no se armó', async () => {
    const tres = await pasadas({ sumados: 3 });
    expect((await db.query<{ m: number }>('select minimo_efectivo($1) as m', [tres])).rows[0].m).toBe(3);
    expect(await resultado(tres)).toMatchObject({ se_armo: false, minimo: 5, sumados: 3 });
    await db.query(`insert into avisos (perfil_id, tipo, evento_id) values ($1, 'se_armo', $2)`, [PERSONAS[0], tres]);
    expect(await resultado(tres)).toMatchObject({ se_armo: true, minimo: 3 });
  });

  it('nada de las que vienen, las que están pasando, canceladas, sin aprobar, de estudiantes ni de un colegio', async () => {
    const ocultas: Pasadas[] = [
      { empezo: '-2 days' }, { empezo: '30 minutes' }, { extra: { cancelado: true } }, { extra: { revision: 'pendiente' } },
      { extra: { revision: 'rechazada' } }, { extra: { publico: 'estudiantes', comunidad_id: COLEGIO } }, { extra: { comunidad_id: COLEGIO } },
    ];
    for (const caso of ocultas) expect(await resultado(await pasadas({ sumados: 5, ...caso })), JSON.stringify(caso)).toBeUndefined();
  });

  it('ninguna columna dice quién, a qué hora ni en qué lugar, y las tablas siguen cerradas', async () => {
    const fila = await resultado(await pasadas({ sumados: 5 }));
    expect(Object.keys(fila).sort()).toEqual(['dia', 'llegaron', 'minimo', 'modalidad', 'se_armo', 'sumados', 'titulo', 'zona']);
    expect(fila).toMatchObject({ titulo: 'Fútbol', zona: 'Zona 4', modalidad: 'presencial' });
    await expect(sinCuenta('select * from llegadas')).rejects.toThrow(/permission denied/);
  });
});
