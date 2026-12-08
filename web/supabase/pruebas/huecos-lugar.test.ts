/**
 * PRUEBA · HAY MESA (s36-1): la tabla huecos_lugar en una base en memoria con todas las migraciones.
 * Adrián (admin) carga huecos en lugares del catálogo; Beto (sin admin) solo ve los activos y futuros,
 * no puede cargar ni quitar, y nadie puede borrar.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ADRIAN = '00000000-0000-0000-0000-0000000000ad';
const BETO = '00000000-0000-0000-0000-00000000000b';
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const EN_REVISION = '00000000-0000-0000-0000-0000000000c2';
const APAGADO = '00000000-0000-0000-0000-0000000000c3';

let db: PGlite;

/** Corre una consulta con la sesión de alguien y devuelve sus filas. */
async function como<T>(id: string, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false);`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const EN_UNA_SEMANA = "now() + interval '7 days'";
const cargarHueco = (id: string, lugar: string, cupo = 6, cuando = EN_UNA_SEMANA) =>
  como<{ id: string }>(id, `insert into huecos_lugar (lugar_id, inicia_en, cupo) values ($1, ${cuando}, $2) returning id`, [lugar, cupo]);
const huecosQueVe = (id: string) => como<{ id: string; nota: string }>(id, 'select id, nota from huecos_lugar order by inicia_en');

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre] of [[ADRIAN, 'Adrián'], [BETO, 'Beto']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, nombre]);
  }
  await db.query('insert into admins (perfil_id) values ($1)', [ADRIAN]);
  for (const [id, estado, activo] of [[CAFE, 'aprobado', true], [EN_REVISION, 'en_revision', true], [APAGADO, 'aprobado', false]]) {
    await db.query(`insert into lugares (id, nombre, tipo, direccion, estado, activo) values ($1, 'Café de prueba', 'cafe', 'Zona 4, Ciudad', $2, $3)`, [id, estado, activo]);
  }
  await db.exec(`set session_replication_role = origin;`);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('hay mesa: huecos de lugares', () => {
  it('Adrián carga un hueco en un lugar del catálogo y lleva la nota de siempre', async () => {
    const [hueco] = await cargarHueco(ADRIAN, CAFE);
    expect(await huecosQueVe(ADRIAN)).toEqual([{ id: hueco.id, nota: 'Mesa a nombre de DORA' }]);
  });

  it('Beto no puede cargar huecos', async () => {
    await expect(cargarHueco(BETO, CAFE)).rejects.toThrow(/row-level security/);
  });

  it('no se carga un hueco en un lugar en revisión ni en uno apagado', async () => {
    await expect(cargarHueco(ADRIAN, EN_REVISION)).rejects.toThrow(/catálogo/);
    await expect(cargarHueco(ADRIAN, APAGADO)).rejects.toThrow(/catálogo/);
  });

  it('el cupo va de 5 a 20', async () => {
    await expect(cargarHueco(ADRIAN, CAFE, 4)).rejects.toThrow(/cupo/);
    await expect(cargarHueco(ADRIAN, CAFE, 21)).rejects.toThrow(/cupo/);
  });

  it('no se carga un hueco que ya pasó', async () => {
    await expect(cargarHueco(ADRIAN, CAFE, 6, "now() - interval '1 hour'")).rejects.toThrow(/pasado/);
  });

  it('Beto ve los huecos activos y futuros, pero no quién los cargó', async () => {
    expect(await huecosQueVe(BETO)).toHaveLength(1);
    await expect(como(BETO, 'select creado_por from huecos_lugar')).rejects.toThrow(/permission denied/);
  });

  it('Beto no puede quitar un hueco; Adrián sí, y deja de verse sin borrarse', async () => {
    const [{ id }] = await huecosQueVe(ADRIAN);
    await como(BETO, 'update huecos_lugar set activo = false where id = $1', [id]);
    expect(await huecosQueVe(BETO)).toHaveLength(1);
    await como(ADRIAN, 'update huecos_lugar set activo = false where id = $1', [id]);
    expect(await huecosQueVe(BETO)).toEqual([]);
    expect(await huecosQueVe(ADRIAN)).toHaveLength(1);
  });

  it('nadie borra huecos ni cambia más que activo', async () => {
    const [{ id }] = await huecosQueVe(ADRIAN);
    await expect(como(ADRIAN, 'delete from huecos_lugar where id = $1', [id])).rejects.toThrow(/permission denied/);
    await expect(como(ADRIAN, 'update huecos_lugar set cupo = 10 where id = $1', [id])).rejects.toThrow(/permission denied/);
  });

  it('sin sesión no se ve nada', async () => {
    await db.exec('set role anon;');
    try {
      await expect(db.query('select id from huecos_lugar')).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec('reset role;');
    }
  });
});
