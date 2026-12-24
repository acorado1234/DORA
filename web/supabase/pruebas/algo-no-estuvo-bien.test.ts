/**
 * PRUEBAS DE "SI ALGO NO ESTUVO BIEN" EN LA BASE (s67-1): un "Algo no estuvo bien" de alguien que llegó
 * hace que el siguiente presencial de quien organizó nazca en revisión, aunque ya tenga uno aprobado.
 * Quien no llegó o "Todo bien" no cambian nada; una aprobación humana lo resuelve; lo virtual no se frena.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-0000000000a1';
const CAMI = '00000000-0000-0000-0000-0000000000c3';
const ADMIN = '00000000-0000-0000-0000-0000000000ad';
const LUGAR = '00000000-0000-0000-0000-00000000001a';
const ORGANIZA = {
  reporte: '00000000-0000-0000-0000-0000000000b1',
  noLlego: '00000000-0000-0000-0000-0000000000b2',
  todoBien: '00000000-0000-0000-0000-0000000000b3',
  aprobado: '00000000-0000-0000-0000-0000000000b4',
  virtual: '00000000-0000-0000-0000-0000000000b5',
};

let db: PGlite;
type Fila = Record<string, unknown>;

/** Corre una consulta con la sesión de alguien y devuelve sus filas. */
async function como(id: string, sql: string, params: unknown[] = []): Promise<Fila[]> {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false);`);
  try {
    return (await db.query<Fila>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

/**
 * Publica como quien organiza, con todos los disparadores y reglas, pero sin pasar por los permisos de
 * columnas (esos tienen sus propias pruebas): aquí se prueba qué revisión le pone la base.
 */
async function conSesion(id: string, sql: string, params: unknown[] = []): Promise<Fila[]> {
  await db.exec(`select set_config('request.jwt.claim.sub', '${id}', false);`);
  try {
    return (await db.query<Fila>(sql, params)).rows;
  } finally {
    await db.exec(`select set_config('request.jwt.claim.sub', '', false);`);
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

/** Un presencial ya pasado de quien organiza, creado hace `dias`, con esta revisión. */
async function presencialPasado(organiza: string, dias: number, revision: string): Promise<string> {
  const [fila] = await sinReglas(
    `insert into eventos (organizador_id, titulo, modalidad, inicia_en, cierra_en, duracion_min, minimo, lugar_id, revision, creado)
     values ($1, 'Ajedrez en el parque', 'presencial', now() - make_interval(days => $2 - 1), now() - make_interval(days => $2), 120, 5, $3, $4,
             now() - make_interval(days => $2)) returning id`,
    [organiza, dias, LUGAR, revision],
  );
  return fila.id as string;
}

/** Quien organiza ya tuvo un presencial aprobado (hace 10 días) y otro después (hace 5), sin revisión. */
async function conHistoria(organiza: string): Promise<string> {
  await presencialPasado(organiza, 10, 'aprobada');
  return presencialPasado(organiza, 5, 'no_requiere');
}

/** Lo que contestó una persona después del encuentro, hace 1 día; `llego` = tenía "Ya llegué". */
async function contesto(evento: string, persona: string, bien: boolean, llego: boolean) {
  await sinReglas('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [evento, persona]);
  if (llego) await sinReglas('insert into llegadas (evento_id, perfil_id) values ($1, $2)', [evento, persona]);
  await sinReglas(`insert into todo_bien (evento_id, perfil_id, bien, creado) values ($1, $2, $3, now() - interval '1 day')`, [evento, persona, bien]);
}

/** Quien organiza publica unas ganas nuevas (con todas las reglas) y devuelve id y revisión. */
async function publica(organiza: string, modalidad = 'presencial'): Promise<{ id: string; revision: string }> {
  const [fila] = await conSesion(
    organiza,
    `insert into eventos (organizador_id, titulo, modalidad, inicia_en, cierra_en, duracion_min, minimo, lugar_id, proposito)
     values ($1, 'Ajedrez otra vez', $2, now() + interval '4 days', now() + interval '2 days', 120, 5, $3,
             'Para gente del barrio que quiere aprender a jugar') returning id, revision`,
    [organiza, modalidad, modalidad === 'presencial' ? LUGAR : null],
  );
  return fila as { id: string; revision: string };
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  const personas = [ANA, CAMI, ADMIN, ...Object.values(ORGANIZA)];
  for (const id of personas) {
    await sinReglas('insert into auth.users (id) values ($1)', [id]);
    await sinReglas(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Persona', 'Docente', '{arte}', now())`, [id]);
  }
  await sinReglas('insert into admins (perfil_id) values ($1)', [ADMIN]);
  await sinReglas(`insert into lugares (id, nombre, tipo, direccion, estado) values ($1, 'Biblioteca Central', 'biblioteca', '6a avenida 10-20, zona 1', 'aprobado')`, [LUGAR]);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('si algo no estuvo bien', () => {
  it('un "Algo no estuvo bien" de alguien que llegó: el siguiente presencial nace pendiente aunque ya tenga uno aprobado', async () => {
    const pasado = await conHistoria(ORGANIZA.reporte);
    await contesto(pasado, ANA, false, true);
    expect((await publica(ORGANIZA.reporte)).revision).toBe('pendiente');
  });

  it('el reporte de alguien que no llegó no cambia nada', async () => {
    const pasado = await conHistoria(ORGANIZA.noLlego);
    await contesto(pasado, CAMI, false, false);
    expect((await publica(ORGANIZA.noLlego)).revision).toBe('no_requiere');
  });

  it('"Todo bien" no cambia nada', async () => {
    const pasado = await conHistoria(ORGANIZA.todoBien);
    await contesto(pasado, ANA, true, true);
    expect((await publica(ORGANIZA.todoBien)).revision).toBe('no_requiere');
  });

  it('cuando admin aprueba ese presencial con aprobar_evento_leido, el siguiente vuelve a no_requiere', async () => {
    const pasado = await conHistoria(ORGANIZA.aprobado);
    await contesto(pasado, ANA, false, true);
    const enRevision = await publica(ORGANIZA.aprobado);
    expect(enRevision.revision).toBe('pendiente');
    await como(ADMIN, 'select public.aprobar_evento_leido($1, $2, $3)', [enRevision.id, 'Ajedrez otra vez', null]);
    expect((await publica(ORGANIZA.aprobado)).revision).toBe('no_requiere');
  });

  it('un virtual no se frena y los mínimos de las reglas de fuego siguen igual', async () => {
    const pasado = await conHistoria(ORGANIZA.virtual);
    await contesto(pasado, ANA, false, true);
    expect((await publica(ORGANIZA.virtual, 'virtual')).revision).toBe('no_requiere');
    await expect(
      conSesion(ORGANIZA.virtual, `insert into eventos (organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
        values ($1, 'De a dos', 'presencial', now() + interval '4 days', now() + interval '2 days', 2, $2)`, [ORGANIZA.virtual, LUGAR]),
    ).rejects.toThrow();
  });

  it('la app no puede llamar a la función interna', async () => {
    await expect(como(ANA, 'select public.tiene_reporte_sin_revisar($1)', [ORGANIZA.reporte])).rejects.toThrow(/permission denied/);
  });
});
