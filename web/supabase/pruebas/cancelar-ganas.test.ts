/**
 * PRUEBA · CANCELAR UNAS GANAS (s60-1): cancelar_ganas(), la tabla cancelaciones y el aviso 'cancelada',
 * en una base en memoria con todas las migraciones. Ana organiza; Beto y Carla van; Diego no va.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ADMIN, ANA, BETO, CARLA, DIEGO] = [1, 2, 3, 4, 5].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const HUECO = '30000000-0000-0000-0000-000000000001';

let db: PGlite;

/** Corre una consulta con la sesión de alguien (o sin sesión) y devuelve sus filas. */
async function como<T>(id: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role ${id ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${id ?? ''}', false);`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

/** Arma datos sin pasar por los disparadores (como si ya hubieran pasado). */
async function sinDisparadores(armar: () => Promise<void>) {
  await db.exec('set session_replication_role = replica;');
  await armar();
  await db.exec('set session_replication_role = origin;');
}

/** Ganas presenciales de Ana con Ana, Beto y Carla apuntadas. */
async function ganasDeAna(empiezaEn = '2 days'): Promise<string> {
  let id = '';
  await sinDisparadores(async () => {
    const { rows } = await db.query<{ id: string }>(
      `insert into eventos (organizador_id, titulo, modalidad, lugar_id, inicia_en, cierra_en, minimo, revision)
       values ($1, 'Ajedrez en el café', 'presencial', $2, now() + $3::interval, now() + $3::interval - interval '1 day', 5, 'aprobada') returning id`,
      [ANA, CAFE, empiezaEn]);
    id = rows[0].id;
    for (const perfil of [ANA, BETO, CARLA]) await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [id, perfil]);
  });
  return id;
}

const cancelar = (quien: string | null, evento: string, motivo: string | null = 'no_puedo') =>
  como(quien, 'select cancelar_ganas($1, $2)', [evento, motivo]);
const estaCancelado = async (id: string) =>
  (await db.query<{ cancelado: boolean }>('select cancelado from eventos where id = $1', [id])).rows[0].cancelado;
const avisadas = async (id: string) =>
  (await db.query<{ perfil_id: string }>(`select perfil_id from avisos where evento_id = $1 and tipo = 'cancelada' order by perfil_id`, [id]))
    .rows.map((f) => f.perfil_id);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await sinDisparadores(async () => {
    for (const [i, id] of [ADMIN, ANA, BETO, CARLA, DIEGO].entries()) {
      await db.query('insert into auth.users (id) values ($1)', [id]);
      await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, `Persona ${i + 1}`]);
    }
    await db.query('insert into admins (perfil_id) values ($1)', [ADMIN]);
    await db.query(`insert into lugares (id, nombre, tipo, direccion, estado, activo) values ($1, 'Café de prueba', 'cafe', 'Zona 4, Ciudad', 'aprobado', true)`, [CAFE]);
  });
}, 60_000);

let ganas: string;
beforeEach(async () => {
  ganas = await ganasDeAna();
});

afterAll(async () => {
  await db?.close();
});

describe('quién puede cancelar', () => {
  it('ni sin sesión, ni quien solo va, ni quien no va', async () => {
    await expect(cancelar(null, ganas)).rejects.toThrow(/permission denied/);
    for (const quien of [BETO, DIEGO]) await expect(cancelar(quien, ganas)).rejects.toThrow(/Solo quien organiza/);
    await expect(cancelar(ANA, HUECO)).rejects.toThrow(/Solo quien organiza/);
    expect(await estaCancelado(ganas)).toBe(false);
  });

  it('quien organiza, con un motivo de la lista', async () => {
    for (const malo of ['me enfermé', 'revision', null]) await expect(cancelar(ANA, ganas, malo)).rejects.toThrow(/motivo de la lista/);
    await cancelar(ANA, ganas, 'clima');
    expect(await estaCancelado(ganas)).toBe(true);
  });

  it('un admin, solo como revisión', async () => {
    await expect(cancelar(ADMIN, ganas, 'clima')).rejects.toThrow(/motivo de la lista/);
    await cancelar(ADMIN, ganas, 'revision');
    expect(await estaCancelado(ganas)).toBe(true);
  });

  it('con el encuentro empezado, no', async () => {
    const empezo = await ganasDeAna('-1 hour');
    await expect(cancelar(ANA, empezo)).rejects.toThrow(/Ya empezó/);
  });

  it('nadie cambia cancelado a mano, ni quien organiza ni un admin', async () => {
    for (const quien of [ANA, ADMIN]) {
      await expect(como(quien, 'update eventos set cancelado = true where id = $1', [ganas])).rejects.toThrow(/permission denied/);
    }
    await cancelar(ANA, ganas);
    await expect(como(ANA, 'update eventos set cancelado = false where id = $1', [ganas])).rejects.toThrow(/permission denied/);
  });
});

describe('a quién se le avisa', () => {
  it('a cada persona que iba, una sola vez aunque se cancele dos veces; a quien canceló, no', async () => {
    await cancelar(ANA, ganas);
    await cancelar(ANA, ganas, 'clima');
    expect(await avisadas(ganas)).toEqual([BETO, CARLA]);
    expect(await como(ANA, 'select motivo from cancelaciones where evento_id = $1', [ganas])).toEqual([{ motivo: 'no_puedo' }]);
  });

  it('si cancela un admin, también a quien organiza', async () => {
    await cancelar(ADMIN, ganas, 'revision');
    expect(await avisadas(ganas)).toEqual([ANA, BETO, CARLA]);
  });

  it('después de cancelar nadie más se suma', async () => {
    await cancelar(ANA, ganas);
    await expect(como(DIEGO, 'insert into inscripciones (evento_id) values ($1)', [ganas])).rejects.toThrow(/fue cancelado/);
  });
});

describe('quién ve el motivo', () => {
  it('quien organiza, quienes iban y un admin; nadie más, y nadie lo escribe', async () => {
    await cancelar(ANA, ganas, 'lugar');
    const ver = (quien: string) => como(quien, 'select motivo, por_admin from cancelaciones where evento_id = $1', [ganas]);
    for (const quien of [ANA, BETO, ADMIN]) expect(await ver(quien)).toEqual([{ motivo: 'lugar', por_admin: false }]);
    expect(await ver(DIEGO)).toEqual([]);
    await expect(como(null, 'select motivo from cancelaciones')).rejects.toThrow(/permission denied/);
    await expect(como(ANA, `update cancelaciones set motivo = 'otro'`)).rejects.toThrow(/permission denied/);
    await expect(como(ANA, 'delete from cancelaciones')).rejects.toThrow(/permission denied/);
  });
});

describe('lo que ya dependía de cancelar', () => {
  it('la mesa que tenían esas ganas vuelve a estar libre', async () => {
    const otras = await ganasDeAna();
    await sinDisparadores(async () => {
      await db.query('update eventos set organizador_id = $1, (inicia_en, cierra_en) = (select inicia_en, cierra_en from eventos where id = $3) where id = $2', [BETO, otras, ganas]);
      await db.query(
        `insert into huecos_lugar (id, lugar_id, inicia_en, duracion_min, cupo, activo, evento_id, creado_por)
         select $1, lugar_id, inicia_en, 90, 8, true, id, $3 from eventos where id = $2`, [HUECO, ganas, ADMIN]);
    });
    const tomar = async () => (await como<{ ok: boolean }>(BETO, 'select tomar_hueco($1, $2) as ok', [HUECO, otras]))[0].ok;
    expect(await tomar()).toBe(false);
    await cancelar(ANA, ganas);
    expect(await tomar()).toBe(true);
  });

  it('borrar la cuenta también les avisa a quienes iban, y no a lo que ya pasó', async () => {
    const pasadas = await ganasDeAna('-2 days');
    await como(ANA, 'select borrar_mi_cuenta()');
    expect(await avisadas(ganas)).toEqual([BETO, CARLA]);
    expect(await avisadas(pasadas)).toEqual([]);
  });
});
