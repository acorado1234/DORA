/**
 * PRUEBA · /SE-ARMA (t03): ganas_por_armarse() sin cuenta, en una base en memoria con todas las migraciones.
 * Solo salen ganas de adultos a las que todavía se puede entrar, primero las que menos faltan,
 * y nunca personas, hora ni lugar exacto.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONAS = [1, 2, 3, 4, 5].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const ABIERTA = '10000000-0000-0000-0000-000000000001';
const SIN_NACER = '10000000-0000-0000-0000-000000000002';
const COLEGIO = '10000000-0000-0000-0000-000000000003';

let db: PGlite;

type Ganas = { titulo: string; van?: number; empieza?: string; cierra?: string; extra?: Record<string, unknown> };

/** Unas ganas presenciales de 5, en 4 días y con decisión en 2, con `van` personas; sin pasar por los triggers. */
async function tirar({ titulo, van = 0, empieza = '4 days', cierra = '2 days', extra = {} }: Ganas): Promise<string> {
  const fila = { titulo, organizador_id: PERSONAS[0], modalidad: 'presencial', lugar_id: CAFE, minimo: 5, ...extra };
  const columnas = Object.keys(fila);
  const { rows: [{ id }] } = await db.query<{ id: string }>(
    `insert into eventos (${columnas.join(', ')}, inicia_en, cierra_en)
     values (${columnas.map((_, i) => `$${i + 1}`).join(', ')}, now() + '${empieza}'::interval, now() + '${cierra}'::interval) returning id`,
    Object.values(fila),
  );
  for (const perfil of PERSONAS.slice(0, van)) await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [id, perfil]);
  return id;
}

async function sinCuenta(consulta: string): Promise<Record<string, unknown>[]> {
  await db.exec('set role anon');
  try {
    return (await db.query<Record<string, unknown>>(consulta)).rows;
  } finally {
    await db.exec('reset role');
  }
}

const titulos = async () => (await sinCuenta('select * from ganas_por_armarse()')).map((g) => g.titulo);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const [i, id] of PERSONAS.entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, `Persona ${i + 1}`]);
  }
  await db.query(`insert into lugares (id, nombre, tipo, direccion, zona, estado, activo) values ($1, 'Café de prueba', 'cafe', '4a avenida', 'Zona 4', 'aprobado', true)`, [CAFE]);
  for (const [id, slug, tipo, miembros] of [[ABIERTA, 'club-abierto', 'abierta', 5], [SIN_NACER, 'sin-nacer', 'abierta', 1], [COLEGIO, 'colegio', 'institucion', 5]] as const) {
    await db.query('insert into comunidades (id, slug, nombre, tipo, creada_por) values ($1, $2, $2, $3, $4)', [id, slug, tipo, PERSONAS[0]]);
    for (const perfil of PERSONAS.slice(0, miembros)) await db.query('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [id, perfil]);
  }
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('las ganas que se están armando, sin cuenta', () => {
  it('sin ganas abiertas, la lista viene vacía', async () => {
    expect(await titulos()).toEqual([]);
  });

  it('salen las abiertas: primero las que menos faltan y al final las que ya se armaron', async () => {
    await tirar({ titulo: 'Faltan 4', van: 1 });
    await tirar({ titulo: 'Se armó', van: 5 });
    await tirar({ titulo: 'Falta 1', van: 4 });
    await tirar({ titulo: 'Faltan 3, del club', van: 2, extra: { comunidad_id: ABIERTA } });
    expect(await titulos()).toEqual(['Falta 1', 'Faltan 3, del club', 'Faltan 4', 'Se armó']);
  });

  it('no salen canceladas, pasadas, sin aprobar, de estudiantes, de un colegio, sin nacer, llenas ni cerradas', async () => {
    const antes = await titulos();
    await tirar({ titulo: 'Cancelada', extra: { cancelado: true } });
    await tirar({ titulo: 'Pasada', van: 5, empieza: '-1 day', cierra: '-2 days' });
    await tirar({ titulo: 'En revisión', extra: { revision: 'pendiente' } });
    await tirar({ titulo: 'Rechazada', extra: { revision: 'rechazada' } });
    await tirar({ titulo: 'De estudiantes', extra: { publico: 'estudiantes', comunidad_id: COLEGIO } });
    await tirar({ titulo: 'Del colegio para todos', extra: { comunidad_id: COLEGIO } });
    await tirar({ titulo: 'De una comunidad sin nacer', extra: { comunidad_id: SIN_NACER } });
    await tirar({ titulo: 'Llena', van: 5, extra: { maximo: 5 } });
    await tirar({ titulo: 'Cerró sin armarse', van: 3, empieza: '5 hours', cierra: '-19 hours' });
    await tirar({ titulo: 'Armada, a menos de 1 hora', van: 5, empieza: '30 minutes', cierra: '-1 day' });
    expect(await titulos()).toEqual(antes);
  });

  it('cerrada la decisión sigue abierta si ya se armó y todavía hay tiempo, aunque alguien se haya bajado', async () => {
    await tirar({ titulo: 'Armada, en 5 horas', van: 5, empieza: '5 hours', cierra: '-19 hours' });
    const liberada = await tirar({ titulo: 'Se liberó un lugar', van: 4, empieza: '5 hours', cierra: '-19 hours' });
    await db.query(`insert into avisos (perfil_id, tipo, evento_id) values ($1, 'se_armo', $2)`, [PERSONAS[0], liberada]);
    expect(await titulos()).toEqual(expect.arrayContaining(['Armada, en 5 horas', 'Se liberó un lugar']));
  });

  it('solo dice qué, día, zona, modalidad y cuántos: nunca personas, hora ni lugar', async () => {
    const [ganas] = await sinCuenta('select * from ganas_por_armarse()');
    expect(Object.keys(ganas).sort()).toEqual(['dia', 'id', 'minimo', 'modalidad', 'titulo', 'van', 'zona']);
    expect(ganas).toMatchObject({ zona: 'Zona 4', minimo: 5 });
    await expect(sinCuenta('select * from eventos')).rejects.toThrow(/permission denied/);
  });

  it('trae 10 como máximo', async () => {
    for (let i = 0; i < 12; i++) await tirar({ titulo: `Relleno ${i}` });
    expect(await titulos()).toHaveLength(10);
  });
});
