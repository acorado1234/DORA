/**
 * PRUEBAS DE SEGURIDAD DE LA BASE: corre la migración real en un Postgres en memoria
 * (PGlite) y prueba que cada regla de RLS haga lo que promete, como si fueran personas
 * distintas intentando hacer trampa. Correr con: npm test
 *
 * Supabase trae el esquema auth y los roles anon/authenticated; aquí se simulan
 * con lo mínimo (auth.users y auth.uid()) para que la migración corra igual.
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const MIGRACIONES = join(__dirname, '..', 'migrations');

const SIMULACION_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

const PERSONAS = {
  ana: '00000000-0000-0000-0000-00000000000a',
  beto: '00000000-0000-0000-0000-00000000000b',
  caro: '00000000-0000-0000-0000-00000000000c',
  dani: '00000000-0000-0000-0000-00000000000d',
  eli: '00000000-0000-0000-0000-00000000000e',
  admin: '00000000-0000-0000-0000-0000000000ad',
} as const;
type Persona = keyof typeof PERSONAS;

let db: PGlite;

/** Corre SQL como una persona con sesión (rol authenticated). */
async function como<T = Record<string, unknown>>(p: Persona, sql: string, params: unknown[] = []) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${PERSONAS[p]}', false);`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

/** Corre SQL sin sesión (rol anon). */
async function sinSesion(sql: string) {
  await db.exec('set role anon;');
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.exec('reset role;');
  }
}

async function crearPerfil(p: Persona, nombre: string) {
  await como(p, `insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [PERSONAS[p], nombre]);
}

const enHoras = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SIMULACION_SUPABASE);
  for (const archivo of readdirSync(MIGRACIONES).sort()) {
    await db.exec(readFileSync(join(MIGRACIONES, archivo), 'utf8'));
  }
  for (const id of Object.values(PERSONAS)) await db.query('insert into auth.users (id) values ($1)', [id]);
});

afterAll(async () => {
  await db?.close();
});

describe('perfiles', () => {
  it('sin confirmar 18+ no hay perfil', async () => {
    await expect(
      como('ana', `insert into perfiles (id, nombre, rol, intereses) values ($1, 'Ana', 'Docente', '{matematica}')`, [PERSONAS.ana]),
    ).rejects.toThrow(/confirmo_mayoria_en/);
  });

  it('cada quien crea solo su propio perfil', async () => {
    await expect(
      como('ana', `insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Beto falso', 'Docente', '{arte}', now())`, [PERSONAS.beto]),
    ).rejects.toThrow(/row-level security/);
    for (const [p, n] of [['ana', 'Ana López'], ['beto', 'Beto Ruiz'], ['caro', 'Caro Paz'], ['dani', 'Dani Sol'], ['eli', 'Eli Mar'], ['admin', 'Admin DORA']] as const) {
      await crearPerfil(p, n);
    }
    await db.query('insert into admins (perfil_id) values ($1)', [PERSONAS.admin]);
  });

  it('los intereses: de 1 a 5 y solo de la lista oficial', async () => {
    const cambiar = (lista: string) => como('ana', `update perfiles set intereses = $1 where id = $2`, [lista, PERSONAS.ana]);
    await expect(cambiar('{}')).rejects.toThrow(/perfiles_intereses_cantidad/);
    await expect(cambiar('{matematica,arte,musica,baile,deporte,lectura}')).rejects.toThrow(/perfiles_intereses_cantidad/);
    await expect(cambiar('{magia}')).rejects.toThrow(/perfiles_intereses_validos/);
    await cambiar('{arte,baile,musica}');
  });

  it('nadie edita el perfil de otra persona', async () => {
    const filas = await como('beto', `update perfiles set nombre = 'Hackeado' where id = $1 returning id`, [PERSONAS.ana]);
    expect(filas).toHaveLength(0);
  });

  it('sin sesión no se ve nada', async () => {
    await expect(sinSesion('select * from perfiles')).rejects.toThrow(/permission denied/);
  });
});

describe('comunidades', () => {
  let baile: string;

  it('cualquiera crea una comunidad, pero nadie se pone el sello Oficial', async () => {
    await expect(
      como('ana', `insert into comunidades (slug, nombre, tipo, verificada) values ('trampa', 'Trampa oficial', 'institucion', true)`),
    ).rejects.toThrow(/permission denied/);
    const [c] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo, area) values ('baile-gt', 'Baile folklórico GT', 'abierta', 'baile') returning id`);
    baile = c.id;
  });

  it('nace al llegar a 5 miembros', async () => {
    const resumen = () => como<{ miembros: number; nacio: boolean }>('ana', 'select miembros, nacio from comunidades_resumen where id = $1', [baile]);
    // Ana la creó: ya es miembro sin hacer nada (lo hace la base).
    expect(await resumen()).toEqual([{ miembros: 1, nacio: false }]);
    await expect(como('ana', 'insert into miembros (comunidad_id) values ($1)', [baile])).rejects.toThrow(/duplicate key/);
    for (const p of ['beto', 'caro', 'dani'] as const) await como(p, 'insert into miembros (comunidad_id) values ($1)', [baile]);
    expect(await resumen()).toEqual([{ miembros: 4, nacio: false }]);
    await como('eli', 'insert into miembros (comunidad_id) values ($1)', [baile]);
    expect(await resumen()).toEqual([{ miembros: 5, nacio: true }]);
  });

  it('nadie une ni saca a otra persona', async () => {
    await expect(
      como('ana', 'insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [baile, PERSONAS.admin]),
    ).rejects.toThrow(/permission denied/);
    const borradas = await como('ana', 'delete from miembros where comunidad_id = $1 and perfil_id = $2 returning perfil_id', [baile, PERSONAS.beto]);
    expect(borradas).toHaveLength(0);
  });
});

describe('instituciones y eventos para estudiantes', () => {
  let colegio: string;

  it('solo quien gestiona una institución verificada publica para estudiantes', async () => {
    const [c] = await como<{ id: string }>('caro', `insert into comunidades (slug, nombre, tipo, subtipo) values ('liceo-prueba', 'Liceo de Prueba', 'institucion', 'Colegio') returning id`);
    colegio = c.id;
    const evento = `insert into eventos (comunidad_id, titulo, modalidad, publico, inicia_en, cierra_en, minimo) values ($1, 'Feria de ciencias', 'presencial', 'estudiantes', $2, $3, 5)`;
    await expect(como('caro', evento, [colegio, enHoras(72), enHoras(48)])).rejects.toThrow(/row-level security/);

    const [v] = await como<{ id: string }>('caro', `insert into verificaciones (comunidad_id, cargo, contacto) values ($1, 'Directora', 'direccion@liceo.edu.gt') returning id`, [colegio]);
    await expect(como('ana', 'select aprobar_verificacion($1)', [v.id])).rejects.toThrow(/Solo un admin/);
    await como('admin', 'select aprobar_verificacion($1)', [v.id]);

    await como('caro', evento, [colegio, enHoras(72), enHoras(48)]);
    const [{ verificada }] = await como<{ verificada: boolean }>('ana', 'select verificada from comunidades where id = $1', [colegio]);
    expect(verificada).toBe(true);
  });

  it('las solicitudes de verificación solo las ve quien pidió y el admin', async () => {
    expect(await como('ana', 'select id from verificaciones')).toHaveLength(0);
    expect(await como('admin', 'select id from verificaciones')).toHaveLength(1);
  });
});

describe('inscripciones y enlace privado', () => {
  let evento: string;

  it('respeta el máximo de cupos', async () => {
    const [e] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, maximo) values ('Taller de guitarra', 'virtual', $1, $2, 2, 3) returning id`, [enHoras(72), enHoras(48)]);
    evento = e.id;
    await como('ana', `insert into eventos_enlaces (evento_id, url) values ($1, 'https://meet.example.com/dora')`, [evento]);
    await como('beto', 'insert into inscripciones (evento_id, cupos) values ($1, 2)', [evento]);
    await expect(como('caro', 'insert into inscripciones (evento_id, cupos) values ($1, 2)', [evento])).rejects.toThrow(/cupos/);
  });

  it('el enlace aparece solo para inscritos cuando el evento despegó', async () => {
    await como('caro', 'insert into inscripciones (evento_id, cupos) values ($1, 1)', [evento]);
    expect(await como('beto', 'select url from eventos_enlaces where evento_id = $1', [evento])).toHaveLength(1);
    expect(await como('dani', 'select url from eventos_enlaces where evento_id = $1', [evento])).toHaveLength(0);
  });

  it('no se inscribe nadie después del cierre', async () => {
    const [e] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo) values ('Cerrado', 'presencial', $1, $2, 1) returning id`, [enHoras(-1), enHoras(-2)]);
    await expect(como('beto', 'insert into inscripciones (evento_id) values ($1)', [e.id])).rejects.toThrow(/cerró/);
  });
});

describe('publicaciones y reportes', () => {
  it('lo publicado solo para una comunidad lo ven sus miembros', async () => {
    const [{ id: colegio }] = await como<{ id: string }>('ana', `select id from comunidades where slug = 'liceo-prueba'`);
    await como('caro', `insert into publicaciones (comunidad_id, texto, alcance) values ($1, 'Aviso interno', 'comunidad')`, [colegio]);
    expect(await como('dani', `select id from publicaciones where texto = 'Aviso interno'`)).toHaveLength(0);
    expect(await como('caro', `select id from publicaciones where texto = 'Aviso interno'`)).toHaveLength(1);
  });

  it('no se publica en una comunidad de la que no sos parte', async () => {
    const [{ id: colegio }] = await como<{ id: string }>('ana', `select id from comunidades where slug = 'liceo-prueba'`);
    await expect(como('dani', `insert into publicaciones (comunidad_id, texto) values ($1, 'Spam')`, [colegio])).rejects.toThrow(/row-level security/);
  });

  it('cualquiera reporta, pero solo el admin ve los reportes', async () => {
    const [{ id }] = await como<{ id: string }>('ana', `insert into publicaciones (texto) values ('Hola DORA') returning id`);
    await como('dani', `insert into reportes (objeto_tipo, objeto_id, motivo) values ('publicacion', $1, 'Contenido inapropiado')`, [id]);
    expect(await como('dani', 'select id from reportes')).toHaveLength(0);
    expect(await como('admin', 'select id from reportes')).toHaveLength(1);
  });
});
