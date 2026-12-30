/**
 * PRUEBA · TU CIELO, base (s18-1): brillo_de_mis_comunidades y lazos_de_mis_comunidades en una base en memoria.
 * El brillo cuenta solo llegadas verificadas de los últimos 7 días, sin quien organiza ni encuentros cancelados;
 * los lazos salen solo con 2 o más en común sin contar a quien pregunta; solo sus comunidades; anon no puede.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EN_COMUN_MIN_PARA_LINEA } from '../../src/dominio/cielo';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const P = Array.from({ length: 8 }, (_, i) => `00000000-0000-0000-0000-0000000002${String(i).padStart(2, '0')}`);
const [YO, ORGANIZA, ANA, BETO, CARLA, DANI, AJENA] = P;
const [AJEDREZ, BICI, DIBUJO] = ['00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000c3'];

let db: PGlite;

async function como<T>(persona: string, consulta: string): Promise<T[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [persona]);
  await db.exec('set role authenticated');
  try {
    return (await db.query<T>(consulta)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`);
  }
}

async function comoAntes(consulta: string, valores: unknown[] = []) {
  await db.exec('set session_replication_role = replica');
  await db.query(consulta, valores);
  await db.exec('set session_replication_role = origin');
}

let numero = 0;
async function encuentro(comunidad: string, llegan: string[], { hace = '1 day', verificada = true, cancelado = false } = {}) {
  const id = `00000000-0000-0000-0000-0000000e${String(++numero).padStart(4, '0')}`;
  await comoAntes(`insert into eventos (id, comunidad_id, organizador_id, titulo, area, modalidad, inicia_en, cierra_en, minimo, revision, cancelado)
    values ($1, $2, $3, 'Ajedrez en el parque', 'arte', 'virtual', now() - $4::interval, now() - $4::interval, 5, 'no_requiere', $5)`,
  [id, comunidad, ORGANIZA, hace, cancelado]);
  for (const persona of llegan) await comoAntes('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, $3)', [id, persona, verificada]);
}

async function miembros(comunidad: string, personas: string[]) {
  for (const id of personas) await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [comunidad, id]);
}

async function brillo(persona: string): Promise<Record<string, number>> {
  const filas = await como<{ comunidad_id: string; llegaron: number }>(persona, 'select * from brillo_de_mis_comunidades()');
  return Object.fromEntries(filas.map((f) => [f.comunidad_id, f.llegaron]));
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [i, id] of P.entries()) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, `Persona ${i + 1}`]);
  }
  for (const [id, slug, nombre] of [[AJEDREZ, 'c-c1', 'Ajedrez'], [BICI, 'c-c2', 'Bici'], [DIBUJO, 'c-c3', 'Dibujo']]) {
    await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por) values ($1, $2, $3, 'abierta', 'arte', $4)`, [id, slug, nombre, ORGANIZA]);
  }
  await miembros(AJEDREZ, [YO, ORGANIZA, ANA, BETO, CARLA]);
  await miembros(BICI, [YO, ANA, BETO]);
  await miembros(DIBUJO, [YO, CARLA, DANI]);
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from llegadas; delete from eventos');
});

afterAll(async () => {
  await db?.close();
});

describe('Tu cielo, base (s18-1)', () => {
  it('el brillo cuenta personas distintas con llegada verificada esta semana', async () => {
    await encuentro(AJEDREZ, [ANA, BETO, CARLA]);
    await encuentro(AJEDREZ, [ANA]);
    expect(await brillo(YO)).toEqual({ [AJEDREZ]: 3, [BICI]: 0, [DIBUJO]: 0 });
  });

  it('no cuentan las de hace más de 7 días, sin verificar, canceladas ni quien organiza', async () => {
    await encuentro(AJEDREZ, [ANA], { hace: '8 days' });
    await encuentro(AJEDREZ, [BETO], { verificada: false });
    await encuentro(AJEDREZ, [CARLA], { cancelado: true });
    await encuentro(AJEDREZ, [ORGANIZA]);
    expect((await brillo(YO))[AJEDREZ]).toBe(0);
  });

  it('cada quien ve solo sus comunidades', async () => {
    expect(Object.keys(await brillo(AJENA))).toEqual([]);
    expect(Object.keys(await brillo(DANI))).toEqual([DIBUJO]);
  });

  it(`los lazos salen solo con ${EN_COMUN_MIN_PARA_LINEA} o más en común, sin contar a quien pregunta`, async () => {
    const lazos = await como<{ comunidad_a: string; comunidad_b: string; en_comun: number }>(YO, 'select * from lazos_de_mis_comunidades()');
    // Ajedrez–Bici comparten Ana y Beto (2); Ajedrez–Dibujo solo Carla (1); Bici–Dibujo nadie más que yo.
    expect(lazos).toEqual([{ comunidad_a: AJEDREZ, comunidad_b: BICI, en_comun: 2 }]);
    expect(await como(AJENA, 'select * from lazos_de_mis_comunidades()')).toEqual([]);
  });

  it('anon no puede llamarlas', async () => {
    await expect(db.exec('set role anon; select * from brillo_de_mis_comunidades()')).rejects.toThrow();
    await db.exec('reset role');
    await expect(db.exec('set role anon; select * from lazos_de_mis_comunidades()')).rejects.toThrow();
    await db.exec('reset role');
  });
});
