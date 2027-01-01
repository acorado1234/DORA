/**
 * PRUEBA · DEL 1.º AL 2.º (s79-1): cuaderno_segunda_vez() en una base en memoria con todas las migraciones.
 * Solo un admin la llama (otro recibe error; anon no puede); cifras bajo 3 salen null; una segunda llegada a los
 * 22 días, sin verificar o a un encuentro cancelado no cuenta; ninguna columna habla de una persona.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONAS = Array.from({ length: 10 }, (_, i) => `00000000-0000-0000-0000-0000000000${String(i + 1).padStart(2, '0')}`);
const [ADMIN, A, B, C, D, E, F, G, H, OTRA] = PERSONAS;

let db: PGlite;
type Fila = Record<string, unknown>;

async function conSesion(persona: string, consulta: string): Promise<Fila[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [persona]);
  await db.exec('set role authenticated');
  try {
    return (await db.query<Fila>(consulta)).rows;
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
/** Un encuentro que empezó hace `dias` días, con llegadas de `llegan` (verificadas salvo que se diga). */
async function encuentro(dias: number, llegan: string[], { verificada = true, cancelado = false } = {}) {
  const id = `00000000-0000-0000-0000-0000000e${String(++numero).padStart(4, '0')}`;
  await comoAntes(`insert into eventos (id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, revision, cancelado)
    values ($1, $2, 'Ajedrez', 'virtual', now() - make_interval(days => $3), now() - make_interval(days => $3 + 1), 5, 'no_requiere', $4)`,
  [id, OTRA, dias, cancelado]);
  for (const persona of llegan) await comoAntes('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, $3)', [id, persona, verificada]);
  return id;
}

async function cerrar(persona: string, tipo: string, veces: number) {
  for (let i = 0; i < veces; i++) {
    await comoAntes('insert into tarjetas_cerradas (perfil_id, tipo, clave) values ($1, $2, gen_random_uuid())', [persona, tipo]);
  }
}

const cuaderno = async (persona = ADMIN) => (await conSesion(persona, 'select * from cuaderno_segunda_vez()'))[0];

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [i, id] of PERSONAS.entries()) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, `Persona ${i + 1}`]);
  }
  await comoAntes('insert into admins (perfil_id) values ($1)', [ADMIN]);
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from llegadas; delete from eventos; delete from tarjetas_cerradas');
});

afterAll(async () => {
  await db?.close();
});

describe('cuaderno_segunda_vez (s79-1)', () => {
  it('quien no es admin recibe un error y anon no puede llamarla', async () => {
    await expect(cuaderno(A)).rejects.toThrow(/Solo un admin/);
    await expect(db.exec('set role anon; select * from cuaderno_segunda_vez()')).rejects.toThrow();
    await db.exec('reset role');
  });

  it('con 2 primeras llegadas sale null; con 3 sale 3', async () => {
    await encuentro(30, [A, B]);
    expect(await cuaderno()).toEqual({ primeras_llegadas: null, con_segunda: null, tarjetas_segunda_vez_cerradas: null, tarjetas_hace_un_mes_cerradas: null });
    await encuentro(25, [C]);
    expect((await cuaderno()).primeras_llegadas).toBe(3);
  });

  it('solo cuenta la segunda llegada verificada, no cancelada y dentro de 21 días', async () => {
    await encuentro(50, [A, B, C, D, E, F]);
    await encuentro(40, [A, B, C]); // 10 días después: cuentan
    await encuentro(28, [D]); // 22 días después: no cuenta
    await encuentro(45, [E], { verificada: false });
    await encuentro(45, [F], { cancelado: true });
    await encuentro(60, [G], { cancelado: true }); // su única llegada es de un cancelado: no es primera
    await encuentro(10, [H]); // primera de hace 10 días: todavía no cuenta
    expect(await cuaderno()).toMatchObject({ primeras_llegadas: 6, con_segunda: 3 });
  });

  it('las tarjetas cerradas se cuentan por tipo, y bajo 3 salen null', async () => {
    await cerrar(A, 'segunda_vez', 2);
    await cerrar(B, 'hace_un_mes', 3);
    expect(await cuaderno()).toMatchObject({ tarjetas_segunda_vez_cerradas: null, tarjetas_hace_un_mes_cerradas: 3 });
  });

  it('ninguna columna trae ids, nombres ni fechas por persona', async () => {
    await encuentro(50, [A, B, C]);
    await encuentro(40, [A, B, C]);
    const fila = await cuaderno();
    expect(Object.keys(fila).sort()).toEqual(['con_segunda', 'primeras_llegadas', 'tarjetas_hace_un_mes_cerradas', 'tarjetas_segunda_vez_cerradas']);
    expect(JSON.stringify(fila)).not.toMatch(/Persona|0000000000|T\d\d:/);
  });
});
