/**
 * PRUEBA · HORAS DE DORA (s7-1): la tabla horas_dora en una base en memoria con todas las migraciones.
 * Sin sesión no se lee; con sesión se lee pero no se escribe; un admin crea y desactiva; una 5.ª activa en la misma zona falla.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ADMIN, COMUN] = [1, 2].map((n) => `00000000-0000-0000-0000-00000000000${n}`);

let db: PGlite;

async function con(rol: 'anon' | 'authenticated', persona: string, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${rol}; select set_config('request.jwt.claim.sub', '${persona}', false);`);
  try {
    return (await db.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const crearHora = (persona: string, zona: string, dia: number, hora: string) =>
  con('authenticated', persona, 'insert into horas_dora (zona, dia_semana, hora) values ($1, $2, $3) returning id', [zona, dia, hora]);
const cambiarActiva = (persona: string, id: string, activa: boolean) =>
  con('authenticated', persona, 'update horas_dora set activa = $2 where id = $1 returning id', [id, activa]);

let SABADO = '';

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const [i, id] of [ADMIN, COMUN].entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, `Persona ${i + 1}`]);
  }
  await db.query('insert into admins (perfil_id) values ($1)', [ADMIN]);
  await db.exec('set session_replication_role = origin');
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('horas_dora', () => {
  it('arranca vacía: no se siembran horas inventadas', async () => {
    expect(await con('authenticated', COMUN, 'select * from horas_dora')).toEqual([]);
  });

  it('un admin crea y desactiva', async () => {
    SABADO = String((await crearHora(ADMIN, 'Zona 10', 6, '10:00'))[0].id);
    await cambiarActiva(ADMIN, SABADO, false);
    expect(await con('authenticated', ADMIN, 'select zona, dia_semana, hora, activa from horas_dora')).toEqual([
      { zona: 'Zona 10', dia_semana: 6, hora: '10:00:00', activa: false },
    ]);
    await cambiarActiva(ADMIN, SABADO, true);
  });

  it('sin sesión no se lee', async () => {
    await expect(con('anon', '', 'select * from horas_dora')).rejects.toThrow(/permission denied/);
  });

  it('con sesión se lee, pero no se crea ni se cambia', async () => {
    expect(await con('authenticated', COMUN, 'select zona from horas_dora')).toEqual([{ zona: 'Zona 10' }]);
    await expect(crearHora(COMUN, 'Zona 10', 3, '18:00')).rejects.toThrow(/row-level security/);
    expect(await cambiarActiva(COMUN, SABADO, false)).toEqual([]);
    await expect(con('authenticated', ADMIN, 'update horas_dora set zona = $2 where id = $1', [SABADO, 'Zona 1'])).rejects.toThrow(/permission denied/);
  });

  it('solo zonas de la lista, día de 0 a 6, hora en minutos exactos y sin repetir', async () => {
    await expect(crearHora(ADMIN, 'Zona 99', 1, '10:00')).rejects.toThrow(/check constraint/);
    await expect(crearHora(ADMIN, 'Zona 10', 7, '10:00')).rejects.toThrow(/check constraint/);
    await expect(crearHora(ADMIN, 'Zona 10', 1, '10:00:30')).rejects.toThrow(/check constraint/);
    await expect(crearHora(ADMIN, 'Zona 10', 6, '10:00')).rejects.toThrow(/duplicate key/);
  });

  it('una 5.ª activa en la misma zona falla; apagada sí entra y otra zona no cuenta', async () => {
    for (const dia of [1, 2, 3]) await crearHora(ADMIN, 'Zona 10', dia, '18:00');
    await expect(crearHora(ADMIN, 'Zona 10', 4, '18:00')).rejects.toThrow(/máximo 4/);
    await cambiarActiva(ADMIN, SABADO, false);
    const quinta = String((await crearHora(ADMIN, 'Zona 10', 4, '18:00'))[0].id);
    await expect(cambiarActiva(ADMIN, SABADO, true)).rejects.toThrow(/máximo 4/);
    expect(await crearHora(ADMIN, 'Mixco', 6, '10:00')).toHaveLength(1);
    expect(quinta).toBeTruthy();
  });
});
