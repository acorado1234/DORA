/**
 * PRUEBAS DE "EL LUGAR RESPONDE" EN LA BASE (s25-1): quien organiza un presencial crea un enlace de un solo
 * encuentro; quien lo abre sin cuenta ve solo lugar, cuándo, cuántos van y la respuesta, y responde una sola vez
 * antes de que termine. Nadie lee el hash; en comunidades de institución o con estudiantes no se crea.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { RESPUESTAS_DEL_LUGAR } from '../../src/dominio/lugar-responde';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-0000000000a1';
const BETO = '00000000-0000-0000-0000-0000000000b2';
const CAMI = '00000000-0000-0000-0000-0000000000c3';
const LUGAR = '00000000-0000-0000-0000-00000000001a';
const COLEGIO = '00000000-0000-0000-0000-0000000000c0';
const INVENTADO = 'ab'.repeat(32);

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

/** Un presencial de Beto que empieza en `horasParaEmpezar` (negativo = ya empezó), con estas personas apuntadas. */
async function encuentro(horasParaEmpezar: number, apuntadas: string[], extra: { comunidad?: string; publico?: string } = {}): Promise<string> {
  const [fila] = await sinReglas(
    `insert into eventos (organizador_id, titulo, modalidad, inicia_en, cierra_en, duracion_min, minimo, lugar_id, comunidad_id, publico)
     values ($1, 'Ajedrez en el parque', 'presencial', now() + make_interval(hours => $2), now() + make_interval(hours => $2 - 24), 120, 5, $3, $4, $5) returning id`,
    [BETO, horasParaEmpezar, LUGAR, extra.comunidad ?? null, extra.publico ?? 'todos'],
  );
  for (const persona of apuntadas) await sinReglas('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [fila.id, persona]);
  return fila.id as string;
}

const crear = async (id: string | null, evento: string) =>
  (await como(id, 'select public.crear_aviso_lugar($1) as codigo', [evento]))[0].codigo as string;
const ver = (codigo: string) => como(null, 'select * from public.ver_aviso_lugar($1)', [codigo]);
const responder = (id: string | null, codigo: string, respuesta: string) =>
  como(id, 'select public.responder_aviso_lugar($1, $2)', [codigo, respuesta]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  for (const [id, nombre] of [[ANA, 'Ana María López'], [BETO, 'Beto'], [CAMI, 'Cami']]) {
    await sinReglas('insert into auth.users (id) values ($1)', [id]);
    await sinReglas(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{arte}', now())`, [id, nombre]);
  }
  await sinReglas(`insert into lugares (id, nombre, tipo, direccion) values ($1, 'Biblioteca Central', 'biblioteca', '6a avenida 10-20, zona 1')`, [LUGAR]);
  await sinReglas(`insert into comunidades (id, slug, nombre, tipo, area, creada_por, verificada) values ($1, 'c-col', 'Colegio', 'institucion', 'arte', $2, true)`, [COLEGIO, BETO]);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('el lugar responde', () => {
  it('sin cuenta, el código da solo 4 campos: lugar, cuándo, cuántos van y la respuesta', async () => {
    const evento = await encuentro(48, [ANA, CAMI]);
    const codigo = await crear(BETO, evento);
    expect(codigo).toMatch(/^[0-9a-f]{64}$/);
    const [vista] = await ver(codigo);
    expect(Object.keys(vista).sort()).toEqual(['apuntados', 'inicia_en', 'lugar', 'respuesta']);
    expect(vista).toMatchObject({ lugar: 'Biblioteca Central', respuesta: null });
    expect(vista.apuntados).toBeGreaterThanOrEqual(2);
  });

  it('con otro código, o uno inventado, nada', async () => {
    const otro = await encuentro(48, [ANA]);
    await crear(BETO, otro);
    expect(await ver(INVENTADO)).toEqual([]);
    expect(await ver('no-es-un-codigo')).toEqual([]);
    await expect(responder(null, INVENTADO, 'los_esperamos')).rejects.toThrow(/ya no sirve/);
  });

  it('responde una vez; la segunda falla y queda la primera; quien organiza recibe el aviso', async () => {
    const evento = await encuentro(48, [ANA]);
    const codigo = await crear(BETO, evento);
    await responder(null, codigo, 'los_esperamos');
    await expect(responder(null, codigo, 'hoy_no')).rejects.toThrow(/ya respondió/);
    expect((await ver(codigo))[0].respuesta).toBe('los_esperamos');
    const avisos = await sinReglas(`select perfil_id from avisos where evento_id = $1 and tipo = 'lugar_respondio'`, [evento]);
    expect(avisos).toEqual([{ perfil_id: BETO }]);
    await expect(crear(BETO, evento)).rejects.toThrow(/ya respondió/);
  });

  it('solo acepta las dos respuestas del dominio', async () => {
    const codigo = await crear(BETO, await encuentro(48, []));
    await expect(responder(null, codigo, 'tal_vez')).rejects.toThrow(/no válida/);
    for (const r of RESPUESTAS_DEL_LUGAR) expect(['los_esperamos', 'hoy_no']).toContain(r);
  });

  it('pedirlo otra vez antes de que respondan deja sin uso el enlace viejo', async () => {
    const evento = await encuentro(48, []);
    const viejo = await crear(BETO, evento);
    const nuevo = await crear(BETO, evento);
    expect(await ver(viejo)).toEqual([]);
    expect(await ver(nuevo)).toHaveLength(1);
  });

  it('quien organiza no se responde a sí mismo; otra persona con cuenta sí puede ser el lugar', async () => {
    const codigo = await crear(BETO, await encuentro(48, []));
    await expect(responder(BETO, codigo, 'los_esperamos')).rejects.toThrow(/para el lugar/);
    await responder(CAMI, codigo, 'hoy_no');
    expect((await ver(codigo))[0].respuesta).toBe('hoy_no');
  });

  it('después del encuentro ya no se ve ni se responde', async () => {
    const evento = await encuentro(48, []);
    const codigo = await crear(BETO, evento);
    await sinReglas(`update eventos set inicia_en = now() - interval '3 hours', cierra_en = now() - interval '27 hours' where id = $1`, [evento]);
    expect(await ver(codigo)).toEqual([]);
    await expect(responder(null, codigo, 'los_esperamos')).rejects.toThrow(/ya no sirve/);
  });

  it('solo quien organiza lo crea; nunca en institución ni con estudiantes', async () => {
    const evento = await encuentro(48, [ANA]);
    await expect(crear(ANA, evento)).rejects.toThrow(/Solo quien organiza/);
    await expect(crear(null, evento)).rejects.toThrow();
    await expect(crear(BETO, await encuentro(48, [], { comunidad: COLEGIO }))).rejects.toThrow(/no lleva enlace/);
    await expect(crear(BETO, await encuentro(48, [], { comunidad: COLEGIO, publico: 'estudiantes' }))).rejects.toThrow(/no lleva enlace/);
  });

  it('nadie lee codigo_hash; la respuesta la ven quien organiza y quienes van, no otros', async () => {
    const evento = await encuentro(48, [ANA]);
    await crear(BETO, evento);
    await expect(como(BETO, 'select codigo_hash from aviso_lugar where evento_id = $1', [evento])).rejects.toThrow();
    await expect(como(null, 'select evento_id from aviso_lugar')).rejects.toThrow();
    await expect(como(BETO, 'insert into aviso_lugar (evento_id, codigo_hash) values ($1, $2)', [evento, INVENTADO])).rejects.toThrow();
    expect(await como(BETO, 'select respuesta from aviso_lugar where evento_id = $1', [evento])).toHaveLength(1);
    expect(await como(ANA, 'select respuesta from aviso_lugar where evento_id = $1', [evento])).toHaveLength(1);
    expect(await como(CAMI, 'select respuesta from aviso_lugar where evento_id = $1', [evento])).toEqual([]);
  });
});
