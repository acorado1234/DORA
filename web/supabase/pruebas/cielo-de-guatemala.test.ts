/**
 * PRUEBA · CIELO DE GUATEMALA (s18-2a): cielo_de_guatemala() en una base en memoria con todas las migraciones.
 * Anon la puede llamar; un departamento con 4 personas no sale pero suma al total; con 5 sale; instituciones,
 * comunidades por invitación y encuentros de estudiantes no cuentan; llegada sin verificar, encuentro cancelado
 * o de hace más de 7 días no cuentan; quien organiza no cuenta; ninguna columna habla de una persona o comunidad.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONAS = Array.from({ length: 12 }, (_, i) => `00000000-0000-0000-0000-0000000000${String(i + 1).padStart(2, '0')}`);
const ORGANIZA = PERSONAS[0];
const GENTE = PERSONAS.slice(1);

let db: PGlite;
type Fila = { departamento: string | null; comunidades: number | null; personas: number | null };

async function comoAntes(consulta: string, valores: unknown[] = []) {
  await db.exec('set session_replication_role = replica');
  await db.query(consulta, valores);
  await db.exec('set session_replication_role = origin');
}

async function cielo(rol: 'anon' | 'authenticated' = 'anon'): Promise<Fila[]> {
  await db.exec(`set role ${rol}`);
  try {
    return (await db.query<Fila>('select * from cielo_de_guatemala() order by departamento nulls last')).rows;
  } finally {
    await db.exec('reset role');
  }
}

let numero = 0;
type Comunidad = { departamento?: string | null; tipo?: string; forma?: string };
async function comunidad({ departamento = 'Guatemala', tipo = 'abierta', forma = 'abierta' }: Comunidad = {}) {
  const n = ++numero;
  const id = `00000000-0000-0000-0000-0000000c${String(n).padStart(4, '0')}`;
  await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por, departamento, forma_de_entrar)
    values ($1, $2, $3, $4, 'arte', $5, $6, $7)`, [id, `c-${n}`, `Comunidad ${n}`, tipo, ORGANIZA, departamento, forma]);
  return id;
}

type Encuentro = { dias?: number; verificada?: boolean; cancelado?: boolean; publico?: string };
async function encuentro(comunidadId: string, llegan: string[], { dias = 2, verificada = true, cancelado = false, publico = 'todos' }: Encuentro = {}) {
  const id = `00000000-0000-0000-0000-0000000e${String(++numero).padStart(4, '0')}`;
  await comoAntes(`insert into eventos (id, comunidad_id, organizador_id, titulo, area, modalidad, inicia_en, cierra_en, minimo, revision, cancelado, publico)
    values ($1, $2, $3, 'Ajedrez', 'arte', 'virtual', now() - make_interval(days => $4), now() - make_interval(days => $4 + 1), 5, 'no_requiere', $5, $6)`,
  [id, comunidadId, ORGANIZA, dias, cancelado, publico]);
  for (const persona of llegan) await comoAntes('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, $3)', [id, persona, verificada]);
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [i, id] of PERSONAS.entries()) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, `Persona ${i + 1}`]);
  }
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from llegadas; delete from eventos; delete from comunidades');
});

afterAll(async () => {
  await db?.close();
});

describe('cielo_de_guatemala (s18-2a)', () => {
  it('anon y cualquier cuenta la pueden llamar; sin movimiento, solo el total en null', async () => {
    expect(await cielo('anon')).toEqual([{ departamento: null, comunidades: null, personas: null }]);
    expect(await cielo('authenticated')).toEqual([{ departamento: null, comunidades: null, personas: null }]);
  });

  it('un departamento con 4 no sale pero suma al total; con 5 sale', async () => {
    await encuentro(await comunidad({ departamento: 'Guatemala' }), GENTE.slice(0, 5));
    await encuentro(await comunidad({ departamento: 'Sacatepéquez' }), GENTE.slice(5, 9));
    expect(await cielo()).toEqual([
      { departamento: 'Guatemala', comunidades: 1, personas: 5 },
      { departamento: null, comunidades: 2, personas: 9 },
    ]);
  });

  it('quien organiza no cuenta y una persona en dos comunidades cuenta una vez', async () => {
    const a = await comunidad();
    const b = await comunidad();
    await encuentro(a, [ORGANIZA, ...GENTE.slice(0, 4)]);
    await encuentro(b, GENTE.slice(0, 4));
    expect(await cielo()).toEqual([{ departamento: null, comunidades: null, personas: null }]);
    await encuentro(b, [GENTE[4]]);
    expect(await cielo()).toEqual([
      { departamento: 'Guatemala', comunidades: 2, personas: 5 },
      { departamento: null, comunidades: 2, personas: 5 },
    ]);
  });

  it('institución, comunidad por invitación y encuentro de estudiantes no cuentan', async () => {
    await encuentro(await comunidad({ tipo: 'institucion' }), GENTE.slice(0, 5));
    await encuentro(await comunidad({ forma: 'invitacion' }), GENTE.slice(0, 5));
    const abierta = await comunidad();
    await encuentro(abierta, GENTE.slice(0, 5), { publico: 'estudiantes' });
    expect(await cielo()).toEqual([{ departamento: null, comunidades: null, personas: null }]);
  });

  it('sin verificar, cancelado, de hace 8 días o sin departamento no cuentan', async () => {
    const c = await comunidad();
    await encuentro(c, GENTE.slice(0, 5), { verificada: false });
    await encuentro(c, GENTE.slice(0, 5), { cancelado: true });
    await encuentro(c, GENTE.slice(0, 5), { dias: 8 });
    await encuentro(await comunidad({ departamento: null }), GENTE.slice(0, 5));
    expect(await cielo()).toEqual([{ departamento: null, comunidades: null, personas: null }]);
  });

  it('solo devuelve departamento, comunidades y personas: nada de nombres ni ids', async () => {
    const columnas = (await db.query<{ nombre: string }>(`select p.parameter_name as nombre from information_schema.parameters p
      join information_schema.routines r on r.specific_name = p.specific_name
      where r.routine_name = 'cielo_de_guatemala' and p.parameter_mode = 'OUT' order by p.ordinal_position`)).rows.map((f) => f.nombre);
    expect(columnas).toEqual(['departamento', 'comunidades', 'personas']);
  });
});
