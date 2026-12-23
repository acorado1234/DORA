/**
 * PRUEBAS DE "SEGUÍ MI ENCUENTRO" EN LA BASE (s66-1): quien va a unas ganas en persona crea un enlace que
 * vence; quien lo abre, sin cuenta, ve solo nombre con inicial, título, lugar, horas y estado. Vencido,
 * revocado o inventado no da nada; nadie lee filas ajenas; una cuenta de estudiante no crea.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-0000000000a1';
const BETO = '00000000-0000-0000-0000-0000000000b2';
const CAMI = '00000000-0000-0000-0000-0000000000c3';
const ESTUDIANTE = '00000000-0000-0000-0000-00000000000e';
const LUGAR = '00000000-0000-0000-0000-00000000001a';
const INVENTADO = 'ab'.repeat(32);

let db: PGlite;
type Fila = Record<string, unknown>;

/** Corre una consulta con la sesión de alguien (o sin sesión, con null) y devuelve sus filas. */
async function como(id: string | null, sql: string, params: unknown[] = []): Promise<Fila[]> {
  await db.exec(`set role ${id ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${id ?? ''}', false);`);
  try {
    return (await db.query<Fila>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

/** Guarda algo sin disparadores (las otras reglas tienen sus propias pruebas). */
async function sinReglas(sql: string, params: unknown[] = []): Promise<Fila[]> {
  await db.exec('set session_replication_role = replica');
  try {
    return (await db.query<Fila>(sql, params)).rows;
  } finally {
    await db.exec('set session_replication_role = origin');
  }
}

/** Unas ganas en persona de Beto, que empezaron hace `horasDesdeInicio` (negativo = faltan), con estas personas apuntadas. */
async function encuentro(horasDesdeInicio: number, apuntadas: string[], titulo = 'Ajedrez en el parque'): Promise<string> {
  const [fila] = await sinReglas(
    `insert into eventos (organizador_id, titulo, modalidad, inicia_en, cierra_en, duracion_min, minimo, lugar_id)
     values ($1, $4, 'presencial', now() - make_interval(hours => $2), now() - make_interval(hours => $2 + 24), 120, 5, $3) returning id`,
    [BETO, horasDesdeInicio, LUGAR, titulo],
  );
  for (const persona of apuntadas) await sinReglas('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [fila.id, persona]);
  return fila.id as string;
}

const crear = async (id: string | null, evento: string) =>
  (await como(id, 'select public.crear_seguimiento($1) as codigo', [evento]))[0].codigo as string;
const leer = (codigo: string) => como(null, 'select * from public.leer_seguimiento($1)', [codigo]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  // Hoy todo perfil confirmó 18+. Para probar la regla, esta base simula la cuenta de estudiante que vendrá.
  await db.exec('alter table perfiles alter column confirmo_mayoria_en drop not null;');
  for (const [id, nombre, mayoria] of [[ANA, 'Ana María López', 'now()'], [BETO, 'Beto', 'now()'], [CAMI, 'Cami', 'now()'], [ESTUDIANTE, 'Eli', 'null']]) {
    await sinReglas('insert into auth.users (id) values ($1)', [id]);
    await sinReglas(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', ${mayoria})`, [id, nombre]);
  }
  await sinReglas(`insert into lugares (id, nombre, tipo, direccion) values ($1, 'Biblioteca Central', 'biblioteca', '6a avenida 10-20, zona 1')`, [LUGAR]);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('seguí mi encuentro', () => {
  it('quien lo abre sin cuenta ve solo nombre con inicial, título, lugar, horas y "todavía no llegó"', async () => {
    const evento = await encuentro(-2, [ANA]);
    const codigo = await crear(ANA, evento);
    expect(codigo).toMatch(/^[0-9a-f]{64}$/);
    const [vista] = await leer(codigo);
    expect(Object.keys(vista).sort()).toEqual(['direccion', 'estado', 'hora', 'inicia_en', 'lugar', 'nombre', 'termina_en', 'titulo']);
    expect(vista).toMatchObject({
      nombre: 'Ana L.', titulo: 'Ajedrez en el parque', lugar: 'Biblioteca Central', direccion: '6a avenida 10-20, zona 1',
      estado: 'no_llego', hora: null,
    });
    expect((vista.termina_en as Date).getTime() - (vista.inicia_en as Date).getTime()).toBe(2 * 3_600_000);
  });

  it('dice cuándo llegó y cuándo dijo que ya está en casa; "algo no estuvo bien" no cuenta como en casa', async () => {
    const evento = await encuentro(1, [ANA]);
    const codigo = await crear(ANA, evento);
    await sinReglas('insert into llegadas (evento_id, perfil_id) values ($1, $2)', [evento, ANA]);
    expect((await leer(codigo))[0]).toMatchObject({ estado: 'llego' });
    expect((await leer(codigo))[0].hora).not.toBeNull();
    await sinReglas('insert into todo_bien (evento_id, perfil_id, bien) values ($1, $2, false)', [evento, ANA]);
    expect((await leer(codigo))[0]).toMatchObject({ estado: 'llego' });
    await sinReglas('update todo_bien set bien = true where evento_id = $1 and perfil_id = $2', [evento, ANA]);
    expect((await leer(codigo))[0]).toMatchObject({ estado: 'en_casa' });
  });

  it('inventado, mal escrito o vacío: nada', async () => {
    expect(await leer(INVENTADO)).toEqual([]);
    expect(await leer('hola')).toEqual([]);
    expect(await leer('')).toEqual([]);
  });

  it('revocado: nada, y no se puede volver a activar', async () => {
    const evento = await encuentro(-2, [ANA]);
    const codigo = await crear(ANA, evento);
    await como(ANA, 'update seguimientos set revocado = true where evento_id = $1', [evento]);
    expect(await leer(codigo)).toEqual([]);
    await expect(como(ANA, 'update seguimientos set revocado = false where evento_id = $1', [evento])).rejects.toThrow(/row-level security/);
  });

  it('un enlace vigente por persona y encuentro: crear otro apaga el anterior', async () => {
    const evento = await encuentro(-2, [ANA]);
    const primero = await crear(ANA, evento);
    const segundo = await crear(ANA, evento);
    expect(primero).not.toBe(segundo);
    expect(await leer(primero)).toEqual([]);
    expect(await leer(segundo)).toHaveLength(1);
    expect(await como(ANA, 'select revocado from seguimientos where evento_id = $1 order by revocado', [evento])).toEqual([
      { revocado: false }, { revocado: true },
    ]);
  });

  it('vencido (3 h después del fin), o de unas ganas canceladas: nada; y ya no se crea', async () => {
    const evento = await encuentro(-2, [ANA]);
    const codigo = await crear(ANA, evento);
    await sinReglas(`update eventos set inicia_en = now() - interval '5 hours 1 minute', cierra_en = now() - interval '2 days' where id = $1`, [evento]);
    expect(await leer(codigo)).toEqual([]);
    await expect(crear(ANA, evento)).rejects.toThrow(/no terminó hace más de 3 h/);

    const otro = await encuentro(-2, [ANA]);
    const delOtro = await crear(ANA, otro);
    await sinReglas('update eventos set cancelado = true where id = $1', [otro]);
    expect(await leer(delOtro)).toEqual([]);
  });

  it('cada código es de su encuentro: muestra ese y no otro; y no se crea para unas ganas a las que no vas', async () => {
    const mio = await encuentro(-2, [ANA]);
    const ajeno = await encuentro(-2, [CAMI], 'Taller de barro');
    const codigo = await crear(ANA, mio);
    expect((await leer(codigo)).map((f) => f.titulo)).toEqual(['Ajedrez en el parque']);
    await expect(crear(ANA, ajeno)).rejects.toThrow(/al que vas/);
    expect(await crear(BETO, mio)).toMatch(/^[0-9a-f]{64}$/); // quien organiza también puede
  });

  it('si se sale de las ganas, el enlace deja de mostrar algo', async () => {
    const evento = await encuentro(-2, [ANA]);
    const codigo = await crear(ANA, evento);
    await sinReglas('delete from inscripciones where evento_id = $1 and perfil_id = $2', [evento, ANA]);
    expect(await leer(codigo)).toEqual([]);
  });

  it('nadie lee ni revoca filas ajenas; sin cuenta no se lista la tabla; el hash no se lee ni se inserta a mano', async () => {
    const evento = await encuentro(-2, [ANA]);
    const codigo = await crear(ANA, evento);
    expect(await como(CAMI, 'select evento_id, revocado from seguimientos where evento_id = $1', [evento])).toEqual([]);
    await como(CAMI, 'update seguimientos set revocado = true where evento_id = $1', [evento]);
    expect(await leer(codigo)).toHaveLength(1);
    await expect(como(null, 'select evento_id from seguimientos')).rejects.toThrow(/permission denied/);
    await expect(como(ANA, 'select codigo_hash from seguimientos')).rejects.toThrow(/permission denied/);
    await expect(
      como(ANA, `insert into seguimientos (codigo_hash, evento_id, expira_en) values ($1, $2, now() + interval '1 day')`, ['cd'.repeat(32), evento]),
    ).rejects.toThrow(/permission denied/);
    await expect(crear(null, evento)).rejects.toThrow(/permission denied/);
  });

  it('una cuenta de estudiante (no 18+) no crea', async () => {
    const evento = await encuentro(-2, [ESTUDIANTE]);
    await expect(crear(ESTUDIANTE, evento)).rejects.toThrow(/Solo una cuenta 18\+/);
  });
});
