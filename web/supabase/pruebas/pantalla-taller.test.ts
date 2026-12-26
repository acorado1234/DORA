/**
 * PRUEBA · PANTALLA DEL TALLER (s70-1): pantalla_taller() en una base en memoria con todas las migraciones.
 * Sin cuenta da el nombre del taller, cuántos entraron (vacío con menos de 5), el título y la hora de sus ganas,
 * y cuántas faltan con el mismo mínimo de la tarjeta (minimo_efectivo). Nunca una columna de persona.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONAS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const [ADMIN] = PERSONAS;
const [ABIERTAS, PENDIENTES, VENCIDAS] = [1, 2, 3].map((n) => `10000000-0000-0000-0000-00000000000${n}`);
const [TALLER, APAGADO, CON_PENDIENTES, CON_VENCIDAS] = [1, 2, 3, 4].map((n) => `20000000-0000-0000-0000-00000000000${n}`);

let db: PGlite;

async function pantalla(rol: 'anon' | 'authenticated', codigo: string) {
  await db.exec(`set role ${rol}; select set_config('request.jwt.claim.sub', '${rol === 'anon' ? '' : PERSONAS[7]}', false);`);
  try {
    return (await db.query<Record<string, unknown>>('select * from pantalla_taller($1)', [codigo])).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

/** Escribe como dueño de la base, sin triggers: así se arma el escenario sin pasar por las reglas de inscripción. */
async function comoDueno(sql: string, params: unknown[] = []) {
  await db.exec('set session_replication_role = replica');
  try {
    await db.query(sql, params);
  } finally {
    await db.exec('set session_replication_role = origin');
  }
}

const anotarEntrado = (persona: string) =>
  comoDueno(`insert into origen_de_perfil (perfil_id, llego_de, taller_id) values ($1, 'taller', $2)`, [persona, TALLER]);
const sumar = (persona: string) => comoDueno('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [ABIERTAS, persona]);
const minimoDeLaTarjeta = async () => Number((await db.query<{ m: number }>('select minimo_efectivo($1) as m', [ABIERTAS])).rows[0].m);
const sumados = async () => Number((await db.query<{ s: number }>('select cupos_ocupados($1) as s', [ABIERTAS])).rows[0].s);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const [i, id] of PERSONAS.entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, `Persona ${i + 1}`]);
  }
  await db.query('insert into admins (perfil_id) values ($1)', [ADMIN]);
  const ganas = `insert into eventos (id, titulo, organizador_id, modalidad, minimo, revision, inicia_en, cierra_en)
    values ($1, 'Café de profes con IA', $2, 'virtual', 5, $3, now() + $4::interval, now() + $4::interval - interval '1 day')`;
  await db.query(ganas, [ABIERTAS, ADMIN, 'no_requiere', '7 days']);
  await db.query(ganas, [PENDIENTES, ADMIN, 'pendiente', '7 days']);
  await db.query(ganas, [VENCIDAS, ADMIN, 'no_requiere', '-1 day']);
  const taller = 'insert into talleres (id, codigo, nombre, evento_id, activo, creado_por) values ($1, $2, $3, $4, $5, $6)';
  await db.query(taller, [TALLER, 'IA2027', 'IA · Colegio de prueba', ABIERTAS, true, ADMIN]);
  await db.query(taller, [APAGADO, 'APAGA1', 'Apagado', ABIERTAS, false, ADMIN]);
  await db.query(taller, [CON_PENDIENTES, 'PEND01', 'Pendiente', PENDIENTES, true, ADMIN]);
  await db.query(taller, [CON_VENCIDAS, 'VENC01', 'Vencido', VENCIDAS, true, ADMIN]);
  await db.exec('set session_replication_role = origin');
  for (const persona of PERSONAS.slice(1, 5)) await anotarEntrado(persona);
  await sumar(PERSONAS[1]);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('pantalla_taller()', () => {
  it('sin cuenta, con 4 entrados: entrados vacío y faltan con el mínimo de la tarjeta', async () => {
    const [fila] = await pantalla('anon', 'IA2027');
    expect(fila).toMatchObject({ nombre: 'IA · Colegio de prueba', entrados: null, titulo: 'Café de profes con IA', se_armo: false });
    expect(fila.faltan).toBe((await minimoDeLaTarjeta()) - (await sumados()));
    expect(fila.inicia_en).toBeInstanceOf(Date);
  });

  it('con 5 entrados dice 5, con sesión o sin ella, y en minúsculas también', async () => {
    await anotarEntrado(PERSONAS[5]);
    expect((await pantalla('anon', 'IA2027'))[0].entrados).toBe(5);
    expect((await pantalla('authenticated', ' ia2027 '))[0].entrados).toBe(5);
  });

  it('no trae ninguna columna de persona', async () => {
    const columnas = Object.keys((await pantalla('anon', 'IA2027'))[0]).sort();
    expect(columnas).toEqual(['entrados', 'faltan', 'inicia_en', 'nombre', 'se_armo', 'titulo']);
  });

  it('nada si el taller está apagado, no existe o sus ganas no están aprobadas o vencieron', async () => {
    for (const codigo of ['APAGA1', 'NOHAY1', 'PEND01', 'VENC01']) expect(await pantalla('anon', codigo)).toEqual([]);
  });

  it('al llegar al mínimo: se_armo y faltan vacío (nunca negativo)', async () => {
    const minimo = await minimoDeLaTarjeta();
    for (const persona of PERSONAS.slice(2, 2 + minimo)) await sumar(persona);
    expect(await sumados()).toBeGreaterThanOrEqual(minimo);
    expect((await pantalla('anon', 'IA2027'))[0]).toMatchObject({ faltan: null, se_armo: true });
  });
});
