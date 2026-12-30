/**
 * PRUEBA · HITOS CELEBRADOS (1b, s72-1b): hito_de_comunidad en una base en memoria con todas las migraciones.
 * Con 9 personas con llegada verificada → null; con 10 → 10; llegadas sin verificar, encuentros cancelados
 * y quien organiza no cuentan; quien no es miembro recibe null y anon no puede llamarla.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ESCALONES_COMUNIDAD } from '../../src/dominio/hitos';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONAS = Array.from({ length: 13 }, (_, i) => `00000000-0000-0000-0000-0000000001${String(i).padStart(2, '0')}`);
const [ORGANIZA, AJENA] = PERSONAS;
const LLEGAN = PERSONAS.slice(2);
const COMUNIDAD = '00000000-0000-0000-0000-0000000000b1';

let db: PGlite;

async function hitoComo(persona: string): Promise<number | null> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [persona]);
  await db.exec('set role authenticated');
  try {
    return (await db.query<{ hito: number | null }>('select hito_de_comunidad($1) as hito', [COMUNIDAD])).rows[0].hito;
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
/** Un encuentro de la comunidad, organizado por ORGANIZA, con llegadas de `llegan`. */
async function encuentro({ llegan = [] as string[], verificada = true, cancelado = false } = {}) {
  const id = `00000000-0000-0000-0000-0000000f${String(++numero).padStart(4, '0')}`;
  await comoAntes(`insert into eventos (id, comunidad_id, organizador_id, titulo, area, modalidad, inicia_en, cierra_en, minimo, revision, cancelado)
    values ($1, $2, $3, 'Ajedrez en el parque', 'arte', 'virtual', now() - interval '1 day', now() - interval '1 day', 5, 'no_requiere', $4)`,
  [id, COMUNIDAD, ORGANIZA, cancelado]);
  for (const persona of llegan) await comoAntes('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, $3)', [id, persona, verificada]);
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [i, id] of PERSONAS.entries()) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, `Persona ${i + 1}`]);
  }
  await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por) values ($1, 'c-b1', 'Ajedrez', 'abierta', 'arte', $2)`, [COMUNIDAD, ORGANIZA]);
  for (const id of [ORGANIZA, ...LLEGAN]) await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [COMUNIDAD, id]);
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from llegadas; delete from eventos');
});

afterAll(async () => {
  await db?.close();
});

describe('hito_de_comunidad (s72-1b)', () => {
  it('usa los mismos escalones que dominio/hitos.ts', async () => {
    const sql = (await db.query<{ src: string }>(`select prosrc as src from pg_proc where proname = 'hito_de_comunidad'`)).rows[0].src;
    expect(sql).toContain(`array[${ESCALONES_COMUNIDAD.join(', ')}]`);
  });

  it('con 9 personas sale null; con 10 sale 10, nunca el número exacto', async () => {
    await encuentro({ llegan: LLEGAN.slice(0, 9) });
    expect(await hitoComo(ORGANIZA)).toBeNull();
    await encuentro({ llegan: LLEGAN.slice(5, 11) });
    expect(await hitoComo(LLEGAN[0])).toBe(10); // 11 personas distintas: el escalón, no 11
  });

  it('llegadas sin verificar, encuentros cancelados y quien organiza no cuentan', async () => {
    await encuentro({ llegan: LLEGAN.slice(0, 9) });
    await encuentro({ llegan: [LLEGAN[9]], verificada: false });
    await encuentro({ llegan: [LLEGAN[10]], cancelado: true });
    await encuentro({ llegan: [ORGANIZA] });
    expect(await hitoComo(ORGANIZA)).toBeNull();
  });

  it('quien no es miembro recibe null y anon no puede llamarla', async () => {
    await encuentro({ llegan: LLEGAN });
    expect(await hitoComo(LLEGAN[0])).toBe(10);
    expect(await hitoComo(AJENA)).toBeNull();
    await expect(db.exec(`set role anon; select hito_de_comunidad('${COMUNIDAD}')`)).rejects.toThrow();
    await db.exec('reset role');
  });
});
