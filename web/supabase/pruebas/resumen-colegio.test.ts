/**
 * PRUEBA · LO QUE MOVIÓ TU COLEGIO (1/2, s74-1): resumen_colegio en una base en memoria con todas las migraciones.
 * Solo el gestor verificado de la comunidad oficial (o un admin) la llama; con 4 personas todo sale null y con 5
 * salen los números; inscripciones sin llegada verificada, llegadas sin verificar y quien organiza no cuentan;
 * ninguna columna trae nombre, foto ni id de persona.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MINIMO_DE_PERSONAS_PARA_MOSTRAR } from '../../src/dominio/resumen-colegio';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONAS = Array.from({ length: 8 }, (_, i) => `00000000-0000-0000-0000-00000000000${i + 1}`);
const [GESTORA, OTRA] = PERSONAS;
const ALUMNOS = PERSONAS.slice(2);
const COLEGIO = '00000000-0000-0000-0000-0000000000a1';
const ABIERTA = '00000000-0000-0000-0000-0000000000a2';
const MES = '2026-11-01';

let db: PGlite;
type Fila = Record<string, unknown>;

async function conSesion(persona: string, consulta: string, valores: unknown[] = []): Promise<Fila[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [persona]);
  await db.exec('set role authenticated');
  try {
    return (await db.query<Fila>(consulta, valores)).rows;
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
/** Un encuentro armado del colegio en noviembre, organizado por la gestora, con llegadas verificadas de `llegan`. */
async function encuentro({ llegan = [] as string[], area = 'arte', inicia = '2026-11-15T18:00:00Z', armado = true } = {}) {
  const id = `00000000-0000-0000-0000-0000000e${String(++numero).padStart(4, '0')}`;
  await comoAntes(`insert into eventos (id, comunidad_id, organizador_id, titulo, area, modalidad, inicia_en, cierra_en, minimo, revision)
    values ($1, $2, $3, 'Club de ajedrez', $4, 'virtual', $5, $5, 5, 'no_requiere')`, [id, COLEGIO, GESTORA, area, inicia]);
  if (armado) await comoAntes(`insert into avisos (perfil_id, tipo, evento_id) values ($1, 'se_armo', $2)`, [GESTORA, id]);
  for (const persona of llegan) await comoAntes('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [id, persona]);
  return id;
}

const resumen = async (persona = GESTORA, comunidad = COLEGIO) =>
  (await conSesion(persona, 'select * from resumen_colegio($1, $2)', [comunidad, MES]))[0];

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [i, id] of PERSONAS.entries()) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, `Persona ${i + 1}`]);
  }
  await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por, verificada) values ($1, 'c-a1', 'Colegio', 'institucion', 'arte', $2, true)`, [COLEGIO, GESTORA]);
  await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por) values ($1, 'c-a2', 'Ajedrez', 'abierta', 'arte', $2)`, [ABIERTA, GESTORA]);
  await comoAntes('insert into gestores (comunidad_id, perfil_id) values ($1, $2)', [COLEGIO, GESTORA]);
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from llegadas; delete from inscripciones; delete from avisos; delete from eventos');
});

afterAll(async () => {
  await db?.close();
});

describe('resumen_colegio (s74-1)', () => {
  it('quien no administra la comunidad oficial recibe un error, y una comunidad abierta no lleva resumen', async () => {
    await expect(resumen(OTRA)).rejects.toThrow(/Solo quien administra/);
    await expect(resumen(GESTORA, ABIERTA)).rejects.toThrow(/solo para comunidades oficiales/);
    await expect(db.exec(`set role anon; select * from resumen_colegio('${COLEGIO}', '${MES}')`)).rejects.toThrow();
    await db.exec('reset role');
  });

  it('con 4 personas todo sale null; con 5 salen los números', async () => {
    await encuentro({ llegan: ALUMNOS.slice(0, MINIMO_DE_PERSONAS_PARA_MOSTRAR - 1) });
    expect(await resumen()).toEqual({ encuentros: null, llegaron: null, volvieron: null, por_tipo: null });

    await encuentro({ llegan: ALUMNOS.slice(0, MINIMO_DE_PERSONAS_PARA_MOSTRAR), area: 'deporte' });
    expect(await resumen()).toEqual({
      encuentros: 2,
      llegaron: 5,
      volvieron: null, // solo 4 volvieron a otro encuentro
      por_tipo: [{ area: 'deporte', encuentros: 1 }], // en arte llegaron 4: no se muestra
    });
  });

  it('inscripciones sin llegada, llegadas sin verificar, quien organiza y otros meses no cuentan', async () => {
    const id = await encuentro({ llegan: ALUMNOS.slice(0, 4) });
    await comoAntes('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [id, ALUMNOS[4]]);
    await comoAntes('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, false)', [id, ALUMNOS[5]]);
    await comoAntes('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [id, GESTORA]);
    await encuentro({ llegan: ALUMNOS, inicia: '2026-12-15T18:00:00Z' });
    await encuentro({ llegan: ALUMNOS, armado: false });
    expect((await resumen()).llegaron).toBeNull();
  });

  it('con 5 que volvieron, volvieron sale; y ninguna columna habla de una persona', async () => {
    await encuentro({ llegan: ALUMNOS });
    await encuentro({ llegan: ALUMNOS });
    const fila = await resumen();
    expect(fila).toMatchObject({ encuentros: 2, llegaron: 6, volvieron: 6, por_tipo: [{ area: 'arte', encuentros: 2 }] });
    expect(Object.keys(fila).sort()).toEqual(['encuentros', 'llegaron', 'por_tipo', 'volvieron']);
    expect(JSON.stringify(fila)).not.toMatch(/Persona|0000000000/);
  });
});
