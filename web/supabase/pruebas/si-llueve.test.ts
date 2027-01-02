/**
 * PRUEBAS DE "SI LLUEVE" EN LA BASE (s52-1): un plan B solo puede ser un lugar del catálogo, techado, de la misma
 * zona y distinto del lugar del encuentro. "Techado" solo lo cambia un admin. El plan B se declara al crear.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ADMIN = '00000000-0000-0000-0000-0000000000a1';
const BETO = '00000000-0000-0000-0000-0000000000b2';
const PARQUE = '00000000-0000-0000-0000-00000000001a';
const BIBLIOTECA = '00000000-0000-0000-0000-00000000002a';
const CAFE_SIN_TECHO = '00000000-0000-0000-0000-00000000003a';
const EN_REVISION = '00000000-0000-0000-0000-00000000004a';
const OTRA_ZONA = '00000000-0000-0000-0000-00000000005a';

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

/** Un presencial de Beto en el parque (sin reglas, para probar solo la del plan B). */
async function encuentroEnElParque(): Promise<string> {
  const [fila] = await sinReglas(
    `insert into eventos (organizador_id, titulo, modalidad, inicia_en, cierra_en, duracion_min, minimo, lugar_id)
     values ($1, 'Ajedrez en el parque', 'presencial', now() + interval '2 days', now() + interval '1 day', 120, 5, $2) returning id`,
    [BETO, PARQUE],
  );
  return fila.id as string;
}

/** Con las reglas prendidas: ponerle un plan B a un encuentro. */
const ponerPlanB = (evento: string, planB: string) =>
  db.query('update eventos set plan_b_lugar_id = $2 where id = $1', [evento, planB]);

const techado = async (lugar: string) =>
  (await sinReglas('select techado from lugares where id = $1', [lugar]))[0].techado;

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [id, nombre] of [[ADMIN, 'Ana'], [BETO, 'Beto']]) {
    await sinReglas('insert into auth.users (id) values ($1)', [id]);
    await sinReglas(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, nombre]);
  }
  await sinReglas('insert into admins (perfil_id) values ($1)', [ADMIN]);
  const lugares: [string, string, string, string, boolean][] = [
    [PARQUE, 'Parque Central', 'Zona 1', 'aprobado', false],
    [BIBLIOTECA, 'Biblioteca Central', ' zona  1', 'aprobado', true],
    [CAFE_SIN_TECHO, 'Café de la esquina', 'Zona 1', 'aprobado', false],
    [EN_REVISION, 'Salón comunal', 'Zona 1', 'en_revision', true],
    [OTRA_ZONA, 'Biblioteca de zona 10', 'Zona 10', 'aprobado', true],
  ];
  for (const [id, nombre, zona, estado, tieneTecho] of lugares) {
    await sinReglas(
      `insert into lugares (id, nombre, tipo, direccion, zona, estado, techado) values ($1, $2, 'municipal', '6a avenida 10-20', $3, $4, $5)`,
      [id, nombre, zona, estado, tieneTecho],
    );
  }
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('si llueve: plan B', () => {
  it('un lugar nuevo nace sin techo', async () => {
    const [fila] = await sinReglas(`insert into lugares (nombre, tipo, direccion) values ('Plaza nueva', 'municipal', 'Calle 1') returning techado`);
    expect(fila.techado).toBe(false);
  });

  it('acepta un plan B techado, aprobado y de la misma zona (aunque la zona venga escrita distinto)', async () => {
    const evento = await encuentroEnElParque();
    await ponerPlanB(evento, BIBLIOTECA);
    const [fila] = await sinReglas('select plan_b_lugar_id from eventos where id = $1', [evento]);
    expect(fila.plan_b_lugar_id).toBe(BIBLIOTECA);
  });

  it('rechaza un plan B sin techo', async () => {
    await expect(ponerPlanB(await encuentroEnElParque(), CAFE_SIN_TECHO)).rejects.toThrow('techado');
  });

  it('rechaza un plan B que no está aprobado', async () => {
    await expect(ponerPlanB(await encuentroEnElParque(), EN_REVISION)).rejects.toThrow('catálogo');
  });

  it('rechaza un plan B de otra zona', async () => {
    await expect(ponerPlanB(await encuentroEnElParque(), OTRA_ZONA)).rejects.toThrow('misma zona');
  });

  it('rechaza que el plan B sea el mismo lugar del encuentro', async () => {
    await sinReglas('update lugares set techado = true where id = $1', [PARQUE]);
    try {
      await expect(ponerPlanB(await encuentroEnElParque(), PARQUE)).rejects.toThrow('otro lugar');
    } finally {
      await sinReglas('update lugares set techado = false where id = $1', [PARQUE]);
    }
  });

  it('eventos sigue con una sola llave hacia lugares (si hubiera dos, eventos(lugares(...)) se rompe en la app)', async () => {
    const [fila] = await sinReglas(
      `select count(*)::int as llaves from pg_constraint where contype = 'f' and conrelid = 'public.eventos'::regclass and confrelid = 'public.lugares'::regclass`,
    );
    expect(fila.llaves).toBe(1);
  });

  it('rechaza un plan B que no existe', async () => {
    await expect(ponerPlanB(await encuentroEnElParque(), '00000000-0000-0000-0000-0000000000ff')).rejects.toThrow('catálogo');
  });

  it('el plan B se declara al crear: se puede poner en el insert, pero no cambiar después', async () => {
    const [permisos] = await sinReglas(
      `select has_column_privilege('authenticated', 'public.eventos', 'plan_b_lugar_id', 'INSERT') as crear,
              has_column_privilege('authenticated', 'public.eventos', 'plan_b_lugar_id', 'UPDATE') as cambiar`,
    );
    expect(permisos).toEqual({ crear: true, cambiar: false });
    const evento = await encuentroEnElParque();
    await expect(como(BETO, 'update eventos set plan_b_lugar_id = $2 where id = $1', [evento, BIBLIOTECA])).rejects.toThrow();
  });
});

describe('si llueve: techado', () => {
  it('quien no es admin no puede cambiar techado', async () => {
    await como(BETO, 'update lugares set techado = true where id = $1', [CAFE_SIN_TECHO]);
    expect(await techado(CAFE_SIN_TECHO)).toBe(false);
    await expect(como(null, 'update lugares set techado = true where id = $1', [CAFE_SIN_TECHO])).rejects.toThrow();
    expect(await techado(CAFE_SIN_TECHO)).toBe(false);
  });

  it('un admin sí lo cambia, y todos lo leen', async () => {
    await como(ADMIN, 'update lugares set techado = true where id = $1', [CAFE_SIN_TECHO]);
    expect(await techado(CAFE_SIN_TECHO)).toBe(true);
    const [fila] = await como(BETO, 'select techado from lugares where id = $1', [CAFE_SIN_TECHO]);
    expect(fila.techado).toBe(true);
    await como(ADMIN, 'update lugares set techado = false where id = $1', [CAFE_SIN_TECHO]);
  });
});
