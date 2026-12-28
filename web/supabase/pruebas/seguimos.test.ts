/**
 * PRUEBA · ¿SEGUIMOS? (1/2, s71-1): avisar_si_esta_callada y seguimos_ahora_no en una base en memoria con todas las
 * migraciones. Solo quien organizó el último encuentro armado (o, en una institución, su gestor verificado) puede
 * llamarla; avisa una vez por silencio y máximo una por semana; con 13 días, ganas abiertas o 1 solo encuentro no
 * hace nada. Los 'Ahora no' de cada quien no los lee nadie más. Los números salen de dominio/seguimos.ts.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DIAS_DE_SILENCIO, DIAS_ENTRE_AVISOS, ENCUENTROS_HECHOS_MINIMOS } from '../../src/dominio/seguimos';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ANA, BETO, CARLA] = [1, 2, 3].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const COMUNIDAD = '00000000-0000-0000-0000-0000000000a1';
const COLEGIO = '00000000-0000-0000-0000-0000000000a2';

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

const haceDias = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

let numero = 0;
/** Un encuentro de `organiza` que empezó (o empieza) en `iniciaEn`; `armado` deja su aviso 'se_armo'. */
async function encuentro(iniciaEn: string, { organiza = ANA, comunidad = COMUNIDAD, armado = true, llegaron = 0 } = {}): Promise<string> {
  const id = `00000000-0000-0000-0000-0000000e${String(++numero).padStart(4, '0')}`;
  await comoAntes(`insert into eventos (id, comunidad_id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, revision)
    values ($1, $2, $3, 'Ajedrez en el parque', 'virtual', $4, $4, 5, 'no_requiere')`, [id, comunidad, organiza, iniciaEn]);
  if (armado) await comoAntes(`insert into avisos (perfil_id, tipo, evento_id) values ($1, 'se_armo', $2)`, [organiza, id]);
  for (const persona of [ANA, BETO, CARLA].slice(0, llegaron)) {
    await comoAntes('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [id, persona]);
  }
  return id;
}

/** La comunidad con 2 encuentros hechos; el último hace `dias` días, con 3 llegadas verificadas. */
async function comunidadCallada(dias = DIAS_DE_SILENCIO + 1, comunidad = COMUNIDAD) {
  await encuentro(haceDias(dias + 7), { comunidad });
  return encuentro(haceDias(dias), { comunidad, llegaron: 3 });
}

const avisar = (persona: string, comunidad = COMUNIDAD) =>
  conSesion(persona, 'select * from avisar_si_esta_callada($1)', [comunidad]);
const avisosCallada = async () =>
  (await db.query<{ perfil_id: string; evento_id: string }>(`select perfil_id, evento_id from avisos where tipo = 'comunidad_callada'`)).rows;

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto'], [CARLA, 'Carla']]) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, nombre]);
  }
  await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por) values ($1, 'c-a1', 'Ajedrez', 'abierta', 'arte', $2)`, [COMUNIDAD, ANA]);
  await comoAntes(`insert into comunidades (id, slug, nombre, tipo, area, creada_por, verificada) values ($1, 'c-a2', 'Colegio', 'institucion', 'arte', $2, true)`, [COLEGIO, CARLA]);
  await comoAntes('insert into gestores (comunidad_id, perfil_id) values ($1, $2)', [COLEGIO, CARLA]);
  for (const id of [COMUNIDAD, COLEGIO]) {
    for (const persona of [ANA, BETO, CARLA]) await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [id, persona]);
  }
}, 60_000);

beforeEach(async () => {
  await db.exec(`delete from avisos; delete from seguimos_ahora_no; delete from llegadas; delete from eventos`);
});

afterAll(async () => {
  await db?.close();
});

describe('¿seguimos? · quién puede', () => {
  it('quien no organizó el último encuentro recibe error', async () => {
    await comunidadCallada();
    await expect(avisar(BETO)).rejects.toThrow(/Solo quien organiza/);
    expect(await avisosCallada()).toEqual([]);
  });

  it('en una institución solo su gestor verificado, aunque otra persona haya organizado', async () => {
    await comunidadCallada(DIAS_DE_SILENCIO + 1, COLEGIO);
    await expect(avisar(ANA, COLEGIO)).rejects.toThrow(/Solo quien organiza/);
    expect(await avisar(CARLA, COLEGIO)).toHaveLength(1);
    expect((await avisosCallada()).map((a) => a.perfil_id)).toEqual([CARLA]);
  });
});

describe('¿seguimos? · cuándo avisa', () => {
  it('callada: devuelve el último encuentro y cuántos llegaron, y deja 1 aviso aunque se llame 2 veces', async () => {
    const ultimo = await comunidadCallada();
    const [fila] = await avisar(ANA);
    expect(fila).toMatchObject({ ultimo_encuentro: ultimo, llegaron: 3, ahora_no_seguidos: 0 });
    await avisar(ANA);
    expect(await avisosCallada()).toEqual([{ perfil_id: ANA, evento_id: ultimo }]);
  });

  it(`con ${DIAS_DE_SILENCIO - 1} días no hace nada`, async () => {
    await comunidadCallada(DIAS_DE_SILENCIO - 1);
    expect(await avisar(ANA)).toEqual([]);
    expect(await avisosCallada()).toEqual([]);
  });

  it('con ganas abiertas no hace nada', async () => {
    await comunidadCallada();
    await encuentro(haceDias(-3), { armado: false });
    expect(await avisar(ANA)).toEqual([]);
  });

  it(`con menos de ${ENCUENTROS_HECHOS_MINIMOS} encuentros hechos no hace nada`, async () => {
    await encuentro(haceDias(DIAS_DE_SILENCIO + 1));
    await encuentro(haceDias(DIAS_DE_SILENCIO + 9), { armado: false });
    expect(await avisar(ANA)).toEqual([]);
  });

  it(`un segundo aviso en menos de ${DIAS_ENTRE_AVISOS} días no sale, aunque sea de otro silencio`, async () => {
    const viejo = await encuentro(haceDias(40));
    await comoAntes(`insert into avisos (perfil_id, tipo, evento_id, creado) values ($1, 'comunidad_callada', $2, $3)`, [ANA, viejo, haceDias(DIAS_ENTRE_AVISOS - 4)]);
    await comunidadCallada();
    expect(await avisar(ANA)).toHaveLength(1);
    expect((await avisosCallada()).map((a) => a.evento_id)).toEqual([viejo]);
  });
});

describe('¿seguimos? · Ahora no', () => {
  it('quien organiza lo deja y se cuenta; nadie más lo lee ni lo deja', async () => {
    await comunidadCallada();
    await conSesion(ANA, 'insert into seguimos_ahora_no (comunidad_id) values ($1)', [COMUNIDAD]);
    await conSesion(ANA, 'insert into seguimos_ahora_no (comunidad_id) values ($1)', [COMUNIDAD]);
    expect((await avisar(ANA))[0]).toMatchObject({ ahora_no_seguidos: 2 });
    expect(await conSesion(BETO, 'select * from seguimos_ahora_no')).toEqual([]);
    await expect(conSesion(BETO, 'insert into seguimos_ahora_no (comunidad_id) values ($1)', [COMUNIDAD])).rejects.toThrow();
    await expect(conSesion(ANA, 'insert into seguimos_ahora_no (comunidad_id, organizador_id) values ($1, $2)', [COMUNIDAD, BETO])).rejects.toThrow();
  });
});
