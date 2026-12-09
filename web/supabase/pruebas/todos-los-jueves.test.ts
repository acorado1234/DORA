/**
 * PRUEBA · TODOS LOS JUEVES (v20261125a): las columnas eventos.ritmo y ritmo_saltadas, las funciones
 * poner_ritmo, saltar_semana_ritmo y pausar_ritmo, y el trigger que pasa el ritmo a las ganas nuevas,
 * en una base en memoria con todas las migraciones. Ana organizó un ajedrez que salió bien (3 llegadas
 * verificadas) y lo vuelve semanal; Beto no puede tocar su ritmo; nadie escribe el ritmo directo.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-00000000000a';
const BETO = '00000000-0000-0000-0000-00000000000b';
const CARLA = '00000000-0000-0000-0000-00000000000c';
const DIEGO = '00000000-0000-0000-0000-00000000000d';
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const PASADO = '10000000-0000-0000-0000-000000000001';
const POCAS = '10000000-0000-0000-0000-000000000002';
const FUTURO = '10000000-0000-0000-0000-000000000003';
const CANCELADO = '10000000-0000-0000-0000-000000000004';
const SIGUIENTE = '10000000-0000-0000-0000-000000000005';

let db: PGlite;

/** Corre una consulta con la sesión de alguien (o sin sesión) y devuelve sus filas. */
async function como<T>(id: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(id
    ? `set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false);`
    : `set role anon;`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const ritmoDe = async (evento: string) =>
  (await db.query<{ ritmo: string | null; ritmo_saltadas: number }>(
    'select ritmo, ritmo_saltadas from eventos where id = $1', [evento],
  )).rows[0];

/** Ganas armadas sin pasar por los triggers: aquí solo se prueba el ritmo. */
async function ganas(id: string, desdeAhora: string, cancelado = false) {
  await db.query(
    `insert into eventos (id, organizador_id, titulo, modalidad, lugar_id, inicia_en, cierra_en, minimo, cancelado)
     values ($1, $2, 'Ajedrez en el café', 'presencial', $3, now() + $4::interval, now() + $4::interval - interval '2 days', 5, $5)`,
    [id, ANA, CAFE, desdeAhora, cancelado],
  );
}

async function llegaron(evento: string, personas: string[]) {
  for (const p of personas) await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [evento, p]);
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto'], [CARLA, 'Carla'], [DIEGO, 'Diego']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, nombre]);
  }
  await db.query(`insert into lugares (id, nombre, tipo, direccion, estado, activo) values ($1, 'Café de prueba', 'cafe', 'Zona 4, Ciudad', 'aprobado', true)`, [CAFE]);
  await ganas(PASADO, '-3 days');
  await ganas(POCAS, '-3 days');
  await ganas(FUTURO, '3 days');
  await ganas(CANCELADO, '-3 days', true);
  await llegaron(PASADO, [BETO, CARLA, DIEGO]);
  await llegaron(POCAS, [BETO, CARLA]);
  await llegaron(CANCELADO, [BETO, CARLA, DIEGO]);
  await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, false)', [POCAS, DIEGO]);
  await db.exec(`set session_replication_role = origin;`);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('todos los jueves: poner el ritmo', () => {
  it('unas ganas nuevas nacen sin ritmo', async () => {
    expect(await ritmoDe(PASADO)).toEqual({ ritmo: null, ritmo_saltadas: 0 });
  });

  it('sin sesión no se puede', async () => {
    await expect(como(null, 'select public.poner_ritmo($1)', [PASADO])).rejects.toThrow(/permission denied/);
  });

  it('nadie escribe el ritmo directo', async () => {
    await expect(como(ANA, `update eventos set ritmo = 'semanal' where id = $1`, [PASADO])).rejects.toThrow(/permission denied/);
    await expect(como(ANA, 'update eventos set ritmo_saltadas = 0 where id = $1', [PASADO])).rejects.toThrow(/permission denied/);
  });

  it('nadie llama la ayuda interna', async () => {
    await expect(como(ANA, 'select public.ganas_del_ritmo($1)', [PASADO])).rejects.toThrow(/permission denied/);
  });

  it('solo quien organizó', async () => {
    await expect(como(BETO, 'select public.poner_ritmo($1)', [PASADO])).rejects.toThrow(/Solo quien organizó/);
  });

  it('no antes de que pase el encuentro', async () => {
    await expect(como(ANA, 'select public.poner_ritmo($1)', [FUTURO])).rejects.toThrow(/Primero que pase/);
  });

  it('no con menos de 3 llegadas verificadas (las sin verificar no cuentan)', async () => {
    await expect(como(ANA, 'select public.poner_ritmo($1)', [POCAS])).rejects.toThrow(/3 llegadas verificadas/);
  });

  it('no en ganas canceladas', async () => {
    await expect(como(ANA, 'select public.poner_ritmo($1)', [CANCELADO])).rejects.toThrow(/se cancelaron/);
  });

  it('Ana lo hace cada semana y todos lo ven', async () => {
    await como(ANA, 'select public.poner_ritmo($1)', [PASADO]);
    const [visto] = await como<{ ritmo: string }>(BETO, 'select ritmo from eventos where id = $1', [PASADO]);
    expect(visto.ritmo).toBe('semanal');
  });
});

describe('todos los jueves: esta semana no y pausa', () => {
  it('Beto no salta la semana de Ana', async () => {
    await expect(como(BETO, 'select public.saltar_semana_ritmo($1)', [PASADO])).rejects.toThrow(/Solo quien organizó/);
  });

  it('"Esta semana no" suma una saltada sin borrar el ritmo', async () => {
    const [{ n }] = await como<{ n: number }>(ANA, 'select public.saltar_semana_ritmo($1) as n', [PASADO]);
    expect(n).toBe(1);
    expect(await ritmoDe(PASADO)).toEqual({ ritmo: 'semanal', ritmo_saltadas: 1 });
  });

  it('no se salta una semana de ganas sin ritmo', async () => {
    await expect(como(ANA, 'select public.saltar_semana_ritmo($1)', [POCAS])).rejects.toThrow(/no tienen ritmo semanal/);
  });

  it('pausado no se salta; retomarlo vuelve a semanal y reinicia las saltadas', async () => {
    await como(ANA, 'select public.pausar_ritmo($1)', [PASADO]);
    expect((await ritmoDe(PASADO)).ritmo).toBe('pausado');
    await expect(como(ANA, 'select public.saltar_semana_ritmo($1)', [PASADO])).rejects.toThrow(/no tienen ritmo semanal/);
    await como(ANA, 'select public.poner_ritmo($1)', [PASADO]);
    expect(await ritmoDe(PASADO)).toEqual({ ritmo: 'semanal', ritmo_saltadas: 0 });
  });

  it('no se pausa lo que no tiene ritmo', async () => {
    await expect(como(ANA, 'select public.pausar_ritmo($1)', [POCAS])).rejects.toThrow(/no tienen ritmo/);
  });
});

describe('todos los jueves: el ritmo viaja a las ganas nuevas', () => {
  it('nadie se pone un ritmo al crear ganas', async () => {
    await expect(como(ANA, `insert into eventos (organizador_id, titulo, ritmo) values ($1, 'x', 'semanal')`, [ANA])).rejects.toThrow(/permission denied/);
  });

  it('al confirmar el borrador, las ganas nuevas toman el ritmo y las anteriores lo sueltan', async () => {
    await como(ANA, 'select public.saltar_semana_ritmo($1)', [PASADO]);
    await db.query(
      `insert into eventos (id, organizador_id, titulo, modalidad, lugar_id, inicia_en, cierra_en, minimo, viene_de, proposito)
       values ($1, $2, 'Ajedrez en el café', 'presencial', $3, now() + interval '4 days', now() + interval '2 days', 5, $4,
               'Ajedrez para docentes de la zona, el mismo grupo de la semana pasada.')`,
      [SIGUIENTE, ANA, CAFE, PASADO],
    );
    const siguiente = await ritmoDe(SIGUIENTE);
    expect(siguiente).toEqual({ ritmo: 'semanal', ritmo_saltadas: 0 });
    expect(await ritmoDe(PASADO)).toEqual({ ritmo: null, ritmo_saltadas: 0 });
  });
});
