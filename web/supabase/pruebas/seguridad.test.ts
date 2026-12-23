/**
 * PRUEBAS DE SEGURIDAD DE LA BASE: corre la migración real en un Postgres en memoria
 * (PGlite) y prueba que cada regla de RLS haga lo que promete, como si fueran personas
 * distintas intentando hacer trampa. Correr con: npm test
 *
 * Supabase trae el esquema auth y los roles anon/authenticated; aquí se simulan
 * con lo mínimo (auth.users y auth.uid()) para que la migración corra igual.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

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
/** Aprobar como lo hace la pantalla: con el texto y lo que hace falta tal como están (aprobar_evento ya no se llama directo). */
const APROBAR_LO_LEIDO = `select aprobar_evento_leido(e.id, e.titulo, e.descripcion, (select h.cosa from eventos_hace_falta h where h.evento_id = e.id))
  from eventos e where e.id = $1`;

async function como<T = Record<string, unknown>>(p: Persona, sql: string, params: unknown[] = []) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${PERSONAS[p]}', false);`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

/**
 * Suma a beto, caro, dani y eli a una comunidad de Ana y después Ana la cierra.
 * Con NACE en 3, en una cerrada solo entran directo los 2 primeros.
 */
async function sumarFundadores(comunidad: string, forma: 'invitacion' | 'primer_encuentro') {
  for (const p of ['beto', 'caro', 'dani', 'eli'] as const) await como(p, 'insert into miembros (comunidad_id) values ($1)', [comunidad]);
  await como('ana', 'update comunidades set forma_de_entrar = $2 where id = $1', [comunidad, forma]);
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
  db = await baseConTodasLasMigraciones();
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

  it('nace al llegar a 3 miembros (mínimos según riesgo)', async () => {
    const resumen = () => como<{ miembros: number; nacio: boolean }>('ana', 'select miembros, nacio from comunidades_resumen where id = $1', [baile]);
    // Ana la creó: ya es miembro sin hacer nada (lo hace la base).
    expect(await resumen()).toEqual([{ miembros: 1, nacio: false }]);
    await expect(como('ana', 'insert into miembros (comunidad_id) values ($1)', [baile])).rejects.toThrow(/duplicate key/);
    await como('beto', 'insert into miembros (comunidad_id) values ($1)', [baile]);
    expect(await resumen()).toEqual([{ miembros: 2, nacio: false }]);
    await como('caro', 'insert into miembros (comunidad_id) values ($1)', [baile]);
    expect(await resumen()).toEqual([{ miembros: 3, nacio: true }]);
    for (const p of ['dani', 'eli'] as const) await como(p, 'insert into miembros (comunidad_id) values ($1)', [baile]);
  });

  it('las ganas siguen sin bajar de 5: la comunidad nace con 3, los encuentros no', async () => {
    expect((await db.query('select public.nace() as ganas, public.nace_comunidad() as comunidad')).rows).toEqual([{ ganas: 5, comunidad: 3 }]);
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
    const [lugar] = await como<{ id: string }>('admin', `insert into lugares (nombre, tipo, direccion, comunidad_id) values ('Liceo de Prueba', 'institucion', 'Zona 1, Guatemala', $1) returning id`, [colegio]);
    const evento = `insert into eventos (comunidad_id, titulo, modalidad, publico, inicia_en, cierra_en, minimo, lugar_id, proposito) values ($1, 'Feria de ciencias', 'presencial', 'estudiantes', $2, $3, 5, $4, 'Feria anual para que los alumnos muestren sus proyectos')`;
    const params = [colegio, enHoras(96), enHoras(47), lugar.id];
    await expect(como('caro', evento, params)).rejects.toThrow(/row-level security/);

    const [v] = await como<{ id: string }>('caro', `insert into verificaciones (comunidad_id, cargo, contacto) values ($1, 'Directora', 'direccion@liceo.edu.gt') returning id`, [colegio]);
    await expect(como('ana', 'select aprobar_verificacion($1)', [v.id])).rejects.toThrow(/Solo un admin/);
    await como('admin', 'select aprobar_verificacion($1)', [v.id]);

    await como('caro', evento, params);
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
    const [e] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, maximo) values ('Taller de guitarra', 'virtual', $1, $2, 5, 6) returning id`, [enHoras(72), enHoras(48)]);
    evento = e.id;
    await como('ana', `insert into eventos_enlaces (evento_id, url) values ($1, 'https://meet.example.com/dora')`, [evento]);
    await como('beto', 'insert into inscripciones (evento_id, cupos) values ($1, 4)', [evento]);
    await expect(como('caro', 'insert into inscripciones (evento_id, cupos) values ($1, 3)', [evento])).rejects.toThrow(/cupos/);
  });

  it('el enlace aparece solo para inscritos cuando el evento despegó', async () => {
    await como('caro', 'insert into inscripciones (evento_id, cupos) values ($1, 1)', [evento]);
    expect(await como('beto', 'select url from eventos_enlaces where evento_id = $1', [evento])).toHaveLength(1);
    expect(await como('dani', 'select url from eventos_enlaces where evento_id = $1', [evento])).toHaveLength(0);
  });

  it('no se inscribe nadie después del cierre', async () => {
    const [e] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo) values ('Cerrado', 'virtual', $1, $2, 5) returning id`, [enHoras(-1), enHoras(-2)]);
    await expect(como('beto', 'insert into inscripciones (evento_id) values ($1)', [e.id])).rejects.toThrow(/cerró/);
  });
});

describe('reglas de fuego en eventos', () => {
  let cafe: string;
  let primero: string;
  const presencial = `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id, proposito)
    values ($1, 'presencial', $2, $3, $4, $5, $6) returning id, revision`;
  const PROPOSITO = 'Practicar guitarra en grupo, para gente que está empezando';

  it('solo un admin agrega lugares al catálogo', async () => {
    await expect(
      como('ana', `insert into lugares (nombre, tipo, direccion) values ('Mi casa', 'otro', 'Mi casa, zona 5')`),
    ).rejects.toThrow(/row-level security/);
    const [c] = await como<{ id: string; nivel: string }>('admin', `insert into lugares (nombre, tipo, direccion, zona, se_consume) values ('Café Central', 'cafe', '6a avenida 10-20', 'Zona 10', true) returning id, nivel`);
    cafe = c.id;
    // Un lugar nuevo es público: no promete ningún acuerdo con DORA.
    expect(c.nivel).toBe('publico');
    await como('admin', `insert into lugares (nombre, tipo, direccion, activo) values ('Cerrado', 'cafe', 'Calle cerrada 1', false)`);
    expect(await como('ana', 'select nombre from lugares order by nombre')).toEqual([{ nombre: 'Café Central' }, { nombre: 'Liceo de Prueba' }]);
  });

  it('todo arranca con 5: no hay eventos con mínimo menor', async () => {
    await expect(
      como('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo) values ('A solas', 'virtual', $1, $2, 1)`, [enHoras(72), enHoras(48)]),
    ).rejects.toThrow(/eventos_minimo_nace/);
  });

  it('presencial solo en un lugar activo del catálogo, nunca una dirección suelta', async () => {
    await expect(
      como('ana', `insert into eventos (titulo, modalidad, lugar, inicia_en, cierra_en, minimo, proposito) values ('En mi casa', 'presencial', 'Te mando la ubicación', $1, $2, 5, $3)`, [enHoras(96), enHoras(47), PROPOSITO]),
    ).rejects.toThrow(/lugar del catálogo/);
    const [{ id: cerrado }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Cerrado'`);
    await expect(como('ana', presencial, ['Guitarra', enHoras(96), enHoras(47), 5, cerrado, PROPOSITO])).rejects.toThrow(/lugar del catálogo/);
  });

  it('un presencial decide si se hace al menos 24 h antes', async () => {
    await expect(como('ana', presencial, ['Guitarra', enHoras(40), enHoras(20), 5, cafe, PROPOSITO])).rejects.toThrow(/eventos_presencial_decide_24h/);
  });

  it('el primer presencial pide propósito y queda esperando revisión', async () => {
    await expect(como('ana', presencial, ['Guitarra', enHoras(96), enHoras(47), 5, cafe, null])).rejects.toThrow(/por qué y para quién/);
    const [e] = await como<{ id: string; revision: string }>('ana', presencial, ['Guitarra', enHoras(96), enHoras(47), 5, cafe, PROPOSITO]);
    primero = e.id;
    expect(e.revision).toBe('pendiente');
  });

  it('mientras espera, solo lo ven quien organiza y el admin, y nadie se inscribe', async () => {
    expect(await como('beto', 'select id from eventos where id = $1', [primero])).toHaveLength(0);
    expect(await como('ana', 'select id from eventos where id = $1', [primero])).toHaveLength(1);
    expect(await como('admin', 'select id from eventos where id = $1', [primero])).toHaveLength(1);
    await expect(como('beto', 'insert into inscripciones (evento_id) values ($1)', [primero])).rejects.toThrow(/todavía no está publicado/);
  });

  it('nadie se aprueba solo', async () => {
    await expect(como('ana', APROBAR_LO_LEIDO, [primero])).rejects.toThrow(/Solo un admin/);
    await expect(como('ana', `update eventos set revision = 'aprobada' where id = $1`, [primero])).rejects.toThrow(/permission denied/);
  });

  it('el admin lo aprueba: se publica y los siguientes ya no esperan', async () => {
    expect(await como('admin', 'select 1 from inscripciones where evento_id = $1', [primero])).toHaveLength(0);
    await como('admin', APROBAR_LO_LEIDO, [primero]);
    expect(await como('beto', 'select id from eventos_resumen where id = $1', [primero])).toHaveLength(1);
    // Quien organiza queda apuntado al aprobarse, sin tocar "Yo también".
    expect(await como('ana', 'select perfil_id from inscripciones where evento_id = $1', [primero])).toEqual([{ perfil_id: PERSONAS.ana }]);
    // Beto todavía no va: ve cuántos van, pero no quiénes.
    expect(await como('beto', 'select perfil_id from inscripciones where evento_id = $1', [primero])).toEqual([]);
    expect(await como('beto', 'select inscritos from eventos_resumen where id = $1', [primero])).toEqual([{ inscritos: 1 }]);
    await como('beto', 'insert into inscripciones (evento_id) values ($1)', [primero]);
    const [segundo] = await como<{ revision: string }>('ana', presencial, ['Guitarra 2', enHoras(120), enHoras(71), 5, cafe, null]);
    expect(segundo.revision).toBe('no_requiere');
    await expect(como('admin', APROBAR_LO_LEIDO, [primero])).rejects.toThrow(/no está esperando/);
  });

  it('quien organiza no puede mover su evento a un lugar fuera del catálogo', async () => {
    const [{ id: cerrado }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Cerrado'`);
    // Desde "Editar unas ganas" (2 nov) el lugar ya no se cambia después de tirarlas.
    await expect(como('ana', 'update eventos set lugar_id = $1 where id = $2', [cerrado, primero])).rejects.toThrow(/permission denied/);
  });

  /** Crea un evento de Ana con cupo para 8 y le pone `cupos` inscritos (todos de Beto). */
  async function eventoConInscritos(modalidad: 'presencial' | 'virtual', cupos: number) {
    const [e] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, maximo, lugar_id)
      values ('Tardíos', $1, $2, $3, 5, 8, $4) returning id`, [modalidad, enHoras(48), enHoras(20), modalidad === 'presencial' ? cafe : null]);
    await como('beto', 'insert into inscripciones (evento_id, cupos) values ($1, $2)', [e.id, cupos]);
    return e.id;
  }
  /** Simula que pasó el tiempo (nadie de la app puede mover la fecha). */
  const moverHoras = (id: string, inicia: number, cierra: number) =>
    db.query('update eventos set inicia_en = $1, cierra_en = $2 where id = $3', [enHoras(inicia), enHoras(cierra), id]);

  it('si ya llegó a su mínimo, se suma gente después de la decisión, hasta 1 h antes', async () => {
    const id = await eventoConInscritos('presencial', 5);
    await moverHoras(id, 3, -22);
    await como('caro', 'insert into inscripciones (evento_id) values ($1)', [id]);
    await moverHoras(id, 0.5, -24);
    await expect(como('dani', 'insert into inscripciones (evento_id) values ($1)', [id])).rejects.toThrow(/ya cerró/);
  });

  it('si no llegó a su mínimo, después de la decisión no entra nadie', async () => {
    const id = await eventoConInscritos('presencial', 2);
    await moverHoras(id, 3, -22);
    await expect(como('caro', 'insert into inscripciones (evento_id) values ($1)', [id])).rejects.toThrow(/no llegó a su mínimo/);
  });

  it('en un virtual que ya llegó, los tardíos entran hasta que empieza', async () => {
    const id = await eventoConInscritos('virtual', 5);
    await moverHoras(id, 0.5, -1);
    await como('caro', 'insert into inscripciones (evento_id) values ($1)', [id]);
  });
});

describe('lugares desde el mapa (OpenStreetMap)', () => {
  const proponer = 'select proponer_lugar($1, $2, $3, $4, $5, $6, $7) as id';
  const cafeDelMapa = ['node/101', 'Café del Mapa', 'amenity=cafe', '5a avenida 1-23, zona 4', 'Zona 4', 14.62, -90.51];
  const presencial = `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id, proposito)
    values ($1, 'presencial', $2, $3, 5, $4, $5) returning id, revision`;
  const PROPOSITO = 'Practicar ajedrez en grupo, para quienes están empezando';
  let nuevo: string;
  let ganasNuevas: string;

  it('cualquiera propone un lugar público del mapa: queda en revisión y nadie más lo ve', async () => {
    [{ id: nuevo }] = await como<{ id: string }>('caro', proponer, cafeDelMapa);
    expect(await como('caro', 'select nombre, estado, se_consume, tipo from lugares where id = $1', [nuevo]))
      .toEqual([{ nombre: 'Café del Mapa', estado: 'en_revision', se_consume: true, tipo: 'cafe' }]);
    expect(await como('dani', 'select id from lugares where id = $1', [nuevo])).toHaveLength(0);
    expect(await como('admin', 'select id from lugares where id = $1', [nuevo])).toHaveLength(1);
  });

  it('nadie ve quién propuso un lugar', async () => {
    await expect(como('caro', 'select propuesto_por from lugares')).rejects.toThrow(/permission denied/);
  });

  it('nada de casas ni direcciones sueltas: solo tipos públicos', async () => {
    await expect(como('caro', proponer, ['way/102', 'Mi casa', 'building=house', 'Calle 1, zona 5', 'Zona 5', 14.6, -90.5]))
      .rejects.toThrow(/solo acepta lugares públicos/);
    await expect(como('caro', `insert into lugares (nombre, tipo, direccion) values ('Mi casa', 'otro', 'Calle 1, zona 5')`))
      .rejects.toThrow(/row-level security/);
  });

  it('el mismo lugar no se duplica', async () => {
    const [{ id }] = await como<{ id: string }>('dani', proponer, cafeDelMapa);
    expect(id).toBe(nuevo);
  });

  it('unas ganas en un lugar nuevo esperan revisión, aunque quien organiza ya tenga presenciales aprobados', async () => {
    const [e] = await como<{ id: string; revision: string }>('ana', presencial, ['Ajedrez', enHoras(96), enHoras(47), nuevo, null]);
    ganasNuevas = e.id;
    expect(e.revision).toBe('pendiente');
    expect(await como('ana', 'select id from lugares where id = $1', [nuevo])).toHaveLength(1);
  });

  it('nadie mueve unas ganas ya publicadas a un lugar nuevo', async () => {
    const [{ id }] = await como<{ id: string }>('ana', `select id from eventos where titulo = 'Guitarra 2'`);
    await expect(como('ana', 'update eventos set lugar_id = $1 where id = $2', [nuevo, id])).rejects.toThrow(/permission denied/);
  });

  it('al aprobar las ganas, el lugar queda en el catálogo para todos', async () => {
    await como('admin', APROBAR_LO_LEIDO, [ganasNuevas]);
    expect(await como('dani', 'select estado from lugares where id = $1', [nuevo])).toEqual([{ estado: 'aprobado' }]);
    const [otra] = await como<{ revision: string }>('ana', presencial, ['Ajedrez 2', enHoras(120), enHoras(71), nuevo, null]);
    expect(otra.revision).toBe('no_requiere');
  });

  it('un lugar rechazado no se vuelve a proponer ni se usa', async () => {
    const [{ id }] = await como<{ id: string }>('caro', proponer, ['way/103', 'Plaza de Prueba', 'shop=mall', 'Calzada 1, zona 11', 'Zona 11', 14.6, -90.55]);
    await db.query(`update lugares set estado = 'rechazado' where id = $1`, [id]);
    await expect(como('dani', proponer, ['way/103', 'Plaza de Prueba', 'shop=mall', 'Calzada 1, zona 11', 'Zona 11', 14.6, -90.55]))
      .rejects.toThrow(/no está disponible/);
    await expect(como('caro', presencial, ['Ajedrez', enHoras(96), enHoras(47), id, PROPOSITO])).rejects.toThrow(/lugar del catálogo/);
  });

  it('nadie llena el catálogo de propuestas: máximo 5 esperando por persona', async () => {
    for (let i = 0; i < 5; i++) {
      await como('eli', proponer, [`node/20${i}`, `Biblioteca ${i}`, 'amenity=library', `Calle ${i}, zona 1`, 'Zona 1', 14.64, -90.51]);
    }
    await expect(como('eli', proponer, ['node/209', 'Biblioteca 9', 'amenity=library', 'Calle 9, zona 1', 'Zona 1', 14.64, -90.51]))
      .rejects.toThrow(/5 lugares esperando/);
  });

  it('rechazar un lugar nuevo rechaza también todas las ganas que lo esperaban', async () => {
    const cafeRechazado = ['node/400', 'Café Rechazado', 'amenity=cafe', 'Calle 4, zona 4', 'Zona 4', 14.61, -90.52];
    const [{ id: lugar }] = await como<{ id: string }>('beto', proponer, cafeRechazado);
    const [deBeto] = await como<{ id: string }>('beto', presencial, ['Ajedrez', enHoras(96), enHoras(47), lugar, PROPOSITO]);
    await como('dani', proponer, cafeRechazado);
    const [deDani] = await como<{ id: string }>('dani', presencial, ['Ajedrez', enHoras(96), enHoras(47), lugar, PROPOSITO]);

    await expect(como('beto', 'select rechazar_lugar($1)', [deBeto.id])).rejects.toThrow(/Solo un admin/);
    await como('admin', 'select rechazar_lugar($1)', [deBeto.id]);
    expect(await como('admin', 'select estado from lugares where id = $1', [lugar])).toEqual([{ estado: 'rechazado' }]);
    expect(await como('admin', 'select revision from eventos where id in ($1, $2)', [deBeto.id, deDani.id]))
      .toEqual([{ revision: 'rechazada' }, { revision: 'rechazada' }]);
  });

  it('un lugar que ya está en el catálogo no se rechaza desde unas ganas', async () => {
    const [ganas] = await como<{ id: string; revision: string }>('caro', presencial, ['Ajedrez', enHoras(96), enHoras(47), nuevo, PROPOSITO]);
    expect(ganas.revision).toBe('pendiente');
    await expect(como('admin', 'select rechazar_lugar($1)', [ganas.id])).rejects.toThrow(/ya está en el catálogo/);
    expect(await como('admin', 'select revision from eventos where id = $1', [ganas.id])).toEqual([{ revision: 'pendiente' }]);
  });

  it('sin perfil no se propone nada', async () => {
    await expect(sinSesion(`select proponer_lugar('node/300', 'Café', 'amenity=cafe', 'Calle 1, zona 1', 'Zona 1', 14.6, -90.5)`))
      .rejects.toThrow(/permission denied/);
  });
});

describe('avisos dentro de la app', () => {
  let ganas: string;
  const avisosDe = (p: Persona) => como<{ tipo: string }>(p, 'select tipo from avisos where evento_id = $1 order by tipo', [ganas]);

  it('al revisar unas ganas, a quien organiza le llega el aviso', async () => {
    const aprobadas = await como<{ tipo: string }>('ana', `select tipo from avisos where tipo = 'aprobada'`);
    expect(aprobadas.length).toBeGreaterThan(0);
  });

  it('cuando faltan 2, avisa a quienes van; al llegar al mínimo, "se armó" a todos', async () => {
    // Quien organiza pidió 6 (más que el mínimo según riesgo, que en virtual sería 2).
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
      values ('Repaso de álgebra', 'virtual', $1, $2, 6) returning id`, [enHoras(72), enHoras(70)]);
    for (const p of ['ana', 'beto', 'caro'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    expect(await avisosDe('ana')).toEqual([]);
    await como('dani', 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    expect(await avisosDe('beto')).toEqual([{ tipo: 'faltan_2' }]);
    expect(await avisosDe('caro')).toEqual([{ tipo: 'faltan_2' }]);
    await como('eli', 'insert into inscripciones (evento_id, cupos) values ($1, 2)', [ganas]);
    expect(await avisosDe('ana')).toEqual([{ tipo: 'faltan_2' }, { tipo: 'se_armo' }]);
    expect(await avisosDe('eli')).toEqual([{ tipo: 'se_armo' }]);
  });

  it('nadie ve los avisos de otra persona ni los crea a mano', async () => {
    expect(await como('admin', 'select id from avisos where evento_id = $1', [ganas])).toHaveLength(0);
    await expect(como('beto', `insert into avisos (perfil_id, tipo, evento_id) values ($1, 'se_armo', $2)`, [PERSONAS.beto, ganas]))
      .rejects.toThrow(/permission denied/);
  });

  it('cada quien marca como leídos solo los suyos', async () => {
    await como('beto', 'update avisos set leido_en = now() where evento_id = $1', [ganas]);
    expect(await como('beto', 'select id from avisos where evento_id = $1 and leido_en is null', [ganas])).toHaveLength(0);
    await como('beto', 'update avisos set leido_en = now() where perfil_id = $1', [PERSONAS.caro]);
    expect(await como('caro', 'select id from avisos where evento_id = $1 and leido_en is null', [ganas])).toHaveLength(2);
    await expect(como('beto', `update avisos set tipo = 'aprobada' where evento_id = $1`, [ganas])).rejects.toThrow(/permission denied/);
  });
});


describe('"Yo también" al mismo tiempo', () => {
  let ganas: string;
  const seArmoDe = (p: Persona) =>
    como<{ n: number }>(p, `select count(*)::int as n from avisos where evento_id = $1 and tipo = 'se_armo'`, [ganas]);
  const inscritos = async () =>
    (await como<{ inscritos: number }>('ana', 'select inscritos from eventos_resumen where id = $1', [ganas]))[0].inscritos;

  it('la misma persona tocando dos veces queda una sola vez', async () => {
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
      values ('Ajedrez a la vez', 'virtual', $1, $2, 6) returning id`, [enHoras(72), enHoras(70)]);
    await como('ana', 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await como('beto', 'insert into inscripciones (evento_id, cupos) values ($1, 3)', [ganas]);
    // El segundo toque choca con la llave (evento, persona); datos/ lo trata como "ya estabas".
    await expect(como('ana', 'insert into inscripciones (evento_id) values ($1)', [ganas])).rejects.toMatchObject({ code: '23505' });
    expect(await como('ana', 'select perfil_id from inscripciones where evento_id = $1 and perfil_id = $2', [ganas, PERSONAS.ana])).toHaveLength(1);
    expect(await inscritos()).toBe(4);
  });

  it('dos personas que entran juntas cuando van 4: "se armó" sale una vez a cada quien y cuenta 6', async () => {
    // Las dos filas en la misma instrucción: el disparador de cada una ya ve a la otra (el peor caso).
    await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2), ($1, $3)', [ganas, PERSONAS.dani, PERSONAS.eli]);
    expect(await inscritos()).toBe(6);
    for (const p of ['ana', 'beto', 'dani', 'eli'] as const) expect(await seArmoDe(p)).toEqual([{ n: 1 }]);
  });

  it('quien llega después de que se armó no repite el aviso a nadie', async () => {
    await como('caro', 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    expect(await inscritos()).toBe(7);
    for (const p of ['ana', 'beto', 'dani', 'eli'] as const) expect(await seArmoDe(p)).toEqual([{ n: 1 }]);
  });
});
describe('"Ya llegué"', () => {
  let ganas: string;
  // Una sola hora de referencia: si se calculan por separado, la decisión puede quedar 1 ms tarde.
  const moverA = (id: string, iniciaEnHoras: number) => {
    const inicia = new Date(Date.now() + iniciaEnHoras * 3_600_000);
    const cierra = new Date(inicia.getTime() - 24 * 3_600_000);
    return db.query('update eventos set inicia_en = $1, cierra_en = $2 where id = $3', [inicia.toISOString(), cierra.toISOString(), id]);
  };

  it('prepara unas ganas en persona con Beto y Caro apuntados', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Ajedrez en el café', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    for (const p of ['beto', 'caro'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ganas]);
  });

  it('fuera de la ventana no se marca: ni 31 min antes ni 1 h 1 min después', async () => {
    await moverA(ganas, 31 / 60);
    await expect(como('beto', 'insert into llegadas (evento_id) values ($1)', [ganas])).rejects.toThrow(/row-level security/);
    await moverA(ganas, -61 / 60);
    await expect(como('beto', 'insert into llegadas (evento_id) values ($1)', [ganas])).rejects.toThrow(/row-level security/);
  });

  it('en la ventana, solo quien está apuntado marca su propia llegada', async () => {
    await moverA(ganas, 0.2);
    await como('beto', 'insert into llegadas (evento_id) values ($1)', [ganas]);
    await expect(como('dani', 'insert into llegadas (evento_id) values ($1)', [ganas])).rejects.toThrow(/row-level security/);
    await expect(como('caro', 'insert into llegadas (evento_id, perfil_id) values ($1, $2)', [ganas, PERSONAS.beto])).rejects.toThrow(/permission denied/);
  });

  it('el teléfono manda solo sí o no: nunca coordenadas', async () => {
    await como('caro', 'insert into llegadas (evento_id, verificada) values ($1, true)', [ganas]);
    expect(await como('caro', 'select verificada from llegadas where evento_id = $1 and perfil_id = $2', [ganas, PERSONAS.caro])).toEqual([{ verificada: true }]);
    await expect(como('caro', 'update llegadas set verificada = false where evento_id = $1', [ganas])).rejects.toThrow(/permission denied/);
  });

  it('la lista la ven las personas apuntadas y el admin, nadie más', async () => {
    expect(await como('caro', 'select perfil_id from llegadas where evento_id = $1 order by creada', [ganas])).toEqual([{ perfil_id: PERSONAS.beto }, { perfil_id: PERSONAS.caro }]);
    expect(await como('admin', 'select perfil_id from llegadas where evento_id = $1', [ganas])).toHaveLength(2);
    expect(await como('dani', 'select perfil_id from llegadas where evento_id = $1', [ganas])).toHaveLength(0);
  });

  it('no guarda coordenadas de nadie', async () => {
    const columnas = await db.query<{ column_name: string }>(`select column_name from information_schema.columns where table_name = 'llegadas'`);
    expect(columnas.rows.map((c) => c.column_name).sort()).toEqual(['creada', 'evento_id', 'perfil_id', 'verificada']);
  });
});

describe('punto de encuentro', () => {
  let ganas: string;

  it('quien organiza lo pone; nadie más lo escribe', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Ajedrez con punto', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    await como('ana', `insert into puntos_encuentro (evento_id, texto) values ($1, 'Mesa del fondo, tablero amarillo')`, [ganas]);
    await como('beto', 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await expect(como('beto', `update puntos_encuentro set texto = 'En mi casa' where evento_id = $1 returning texto`, [ganas])).resolves.toEqual([]);
    await expect(como('caro', `insert into puntos_encuentro (evento_id, texto) values ($1, 'Otro lado')`, [ganas])).rejects.toThrow(/row-level security|duplicate key/);
  });

  it('lo ven quien organiza, quienes se sumaron y admins; nadie más', async () => {
    const texto = [{ texto: 'Mesa del fondo, tablero amarillo' }];
    expect(await como('ana', 'select texto from puntos_encuentro where evento_id = $1', [ganas])).toEqual(texto);
    expect(await como('beto', 'select texto from puntos_encuentro where evento_id = $1', [ganas])).toEqual(texto);
    expect(await como('admin', 'select texto from puntos_encuentro where evento_id = $1', [ganas])).toEqual(texto);
    expect(await como('caro', 'select texto from puntos_encuentro where evento_id = $1', [ganas])).toEqual([]);
  });

  it('quien organiza lo cambia (sin tocar a qué ganas pertenece)', async () => {
    await expect(como('ana', `update puntos_encuentro set evento_id = evento_id where evento_id = $1`, [ganas])).rejects.toThrow(/permission denied/);
    await como('ana', `update puntos_encuentro set texto = 'En la entrada' where evento_id = $1`, [ganas]);
    expect(await como('beto', 'select texto from puntos_encuentro where evento_id = $1', [ganas])).toEqual([{ texto: 'En la entrada' }]);
  });
});

describe('¿Repetimos?', () => {
  let ganas: string;
  const terminarHaceHoras = (id: string, horas: number) => {
    const inicia = new Date(Date.now() - horas * 3_600_000);
    const cierra = new Date(inicia.getTime() - 24 * 3_600_000);
    return db.query('update eventos set inicia_en = $1, cierra_en = $2, duracion_min = 60 where id = $3', [inicia.toISOString(), cierra.toISOString(), id]);
  };

  it('prepara unas ganas donde Beto y Caro llegaron y Dani solo se apuntó', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Ajedrez para repetir', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    for (const p of ['beto', 'caro', 'dani'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await db.query(`update eventos set inicia_en = now() + interval '10 minutes', cierra_en = now() + interval '10 minutes' - interval '24 hours' where id = $1`, [ganas]);
    for (const p of ['beto', 'caro'] as const) await como(p, 'insert into llegadas (evento_id) values ($1)', [ganas]);
  });

  it('antes de que termine, nadie vota', async () => {
    await expect(como('beto', 'insert into repeticiones (evento_id, quiere) values ($1, true)', [ganas])).rejects.toThrow(/row-level security/);
  });

  it('ya terminadas, vota solo quien llegó, y solo por sí', async () => {
    await terminarHaceHoras(ganas, 3);
    await como('beto', 'insert into repeticiones (evento_id, quiere) values ($1, true)', [ganas]);
    await como('caro', 'insert into repeticiones (evento_id, quiere) values ($1, false)', [ganas]);
    await expect(como('dani', 'insert into repeticiones (evento_id, quiere) values ($1, true)', [ganas])).rejects.toThrow(/row-level security/);
    await expect(como('eli', 'insert into repeticiones (evento_id, quiere) values ($1, true)', [ganas])).rejects.toThrow(/row-level security/);
    await expect(como('caro', 'insert into repeticiones (evento_id, perfil_id, quiere) values ($1, $2, true)', [ganas, PERSONAS.dani])).rejects.toThrow(/permission denied/);
  });

  it('cada quien ve y cambia solo su voto', async () => {
    expect(await como('beto', 'select perfil_id, quiere from repeticiones where evento_id = $1', [ganas])).toEqual([{ perfil_id: PERSONAS.beto, quiere: true }]);
    await como('caro', 'update repeticiones set quiere = true where evento_id = $1', [ganas]);
    await como('beto', 'update repeticiones set quiere = false where evento_id = $1 and perfil_id = $2', [ganas, PERSONAS.caro]);
    expect(await como('caro', 'select quiere from repeticiones where evento_id = $1', [ganas])).toEqual([{ quiere: true }]);
  });

  it('quien organiza ve solo cuántos quieren repetir, nunca quién', async () => {
    expect(await como('ana', 'select contar_repetimos($1) as n', [ganas])).toEqual([{ n: 2 }]);
    expect(await como('ana', 'select perfil_id from repeticiones where evento_id = $1', [ganas])).toEqual([]);
    await expect(como('beto', 'select contar_repetimos($1)', [ganas])).rejects.toThrow(/Solo quien organiza/);
  });
});

describe('cómo se entra a una comunidad', () => {
  let cerrada: string;
  const crear = (p: Persona, slug: string, forma: string) =>
    como<{ id: string }>(p, `insert into comunidades (slug, nombre, tipo, forma_de_entrar) values ($1, $2, 'abierta', $3) returning id`, [slug, `Comunidad ${slug}`, forma]);

  it('las que ya existían quedan abiertas', async () => {
    const filas = await db.query<{ forma_de_entrar: string }>(`select distinct forma_de_entrar from comunidades`);
    expect(filas.rows).toEqual([{ forma_de_entrar: 'abierta' }]);
  });

  it('mientras no nace, cualquiera se une: son sus fundadores', async () => {
    [{ id: cerrada }] = await crear('ana', 'lectura-al-encuentro', 'primer_encuentro');
    await como('beto', 'insert into miembros (comunidad_id) values ($1)', [cerrada]);
    await como('caro', 'insert into miembros (comunidad_id) values ($1)', [cerrada]);
    expect(await como('ana', 'select nacio, forma_de_entrar from comunidades_resumen where id = $1', [cerrada])).toEqual([{ nacio: true, forma_de_entrar: 'primer_encuentro' }]);
  });

  it('ya nacida, "Al primer encuentro" y "Con invitación" no dejan entrar con Unirme', async () => {
    await expect(como('admin', 'insert into miembros (comunidad_id) values ($1)', [cerrada])).rejects.toThrow(/row-level security/);
    await como('ana', `update comunidades set forma_de_entrar = 'invitacion' where id = $1`, [cerrada]);
    await expect(como('admin', 'insert into miembros (comunidad_id) values ($1)', [cerrada])).rejects.toThrow(/row-level security/);
    await como('ana', `update comunidades set forma_de_entrar = 'abierta' where id = $1`, [cerrada]);
    await como('admin', 'insert into miembros (comunidad_id) values ($1)', [cerrada]);
  });

  it('solo quien la creó cambia la forma, y solo a una de las tres', async () => {
    await como('beto', `update comunidades set forma_de_entrar = 'invitacion' where id = $1`, [cerrada]);
    expect(await como('ana', 'select forma_de_entrar from comunidades where id = $1', [cerrada])).toEqual([{ forma_de_entrar: 'abierta' }]);
    await expect(como('ana', `update comunidades set forma_de_entrar = 'secreta' where id = $1`, [cerrada])).rejects.toThrow(/check constraint/);
  });
});

describe('entrar a una comunidad "Con invitación"', () => {
  let club: string;

  it('solo quien ya es miembro crea su código', async () => {
    [{ id: club }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo, forma_de_entrar) values ('club-invitacion', 'Club invitación', 'abierta', 'abierta') returning id`);
    await sumarFundadores(club, 'invitacion');
    await como('beto', `insert into invitaciones_comunidad (codigo, comunidad_id) values ('club2345', $1)`, [club]);
    await expect(como('admin', `insert into invitaciones_comunidad (codigo, comunidad_id) values ('adm12345', $1)`, [club])).rejects.toThrow(/row-level security/);
    expect(await como('caro', 'select codigo from invitaciones_comunidad')).toEqual([]);
  });

  it('el enlace dice solo "Beto B.", y solo si el código es de esa comunidad', async () => {
    const [{ quien }] = await como<{ quien: string | null }>('admin', `select quien_invita_a_comunidad('club2345', $1) as quien`, [club]);
    expect(quien).toMatch(/^\S+( \S\.)?$/);
    expect(await como('admin', `select quien_invita_a_comunidad('noexiste', $1) as quien`, [club])).toEqual([{ quien: null }]);
    await expect(como('admin', `select invitador_de_comunidad('club2345', $1)`, [club])).rejects.toThrow(/permission denied/);
  });

  it('sin código no se entra; con el código, sí', async () => {
    await expect(como('admin', 'insert into miembros (comunidad_id) values ($1)', [club])).rejects.toThrow(/row-level security/);
    await expect(como('admin', `select unirme_con_invitacion($1, 'noexiste')`, [club])).rejects.toThrow(/ya no sirve/);
    await como('admin', `select unirme_con_invitacion($1, 'club2345')`, [club]);
    expect(await como('admin', 'select perfil_id from miembros where comunidad_id = $1 and perfil_id = $2', [club, PERSONAS.admin])).toHaveLength(1);
  });

  it('no sirve para comunidades que se entran de otra forma', async () => {
    await como('ana', `update comunidades set forma_de_entrar = 'primer_encuentro' where id = $1`, [club]);
    await expect(como('admin', `select unirme_con_invitacion($1, 'club2345')`, [club])).rejects.toThrow(/no se entra con invitación/);
    await como('ana', `update comunidades set forma_de_entrar = 'invitacion' where id = $1`, [club]);
  });

  it('si quien invitó se sale, su enlace ya no sirve', async () => {
    await como('beto', 'delete from miembros where comunidad_id = $1', [club]);
    await como('admin', 'delete from miembros where comunidad_id = $1', [club]);
    await expect(como('admin', `select unirme_con_invitacion($1, 'club2345')`, [club])).rejects.toThrow(/ya no sirve/);
    expect(await como('admin', `select quien_invita_a_comunidad('club2345', $1) as quien`, [club])).toEqual([{ quien: null }]);
  });
});

describe('dar la bienvenida', () => {
  let club: string;
  let ganas: string;

  it('prepara una comunidad "Al primer encuentro" y unas ganas donde el admin llegó y Dani no', async () => {
    [{ id: club }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo, forma_de_entrar) values ('club-bienvenida', 'Club bienvenida', 'abierta', 'abierta') returning id`);
    // Nace con 5 fundadores; el admin queda afuera.
    await sumarFundadores(club, 'primer_encuentro');
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (comunidad_id, titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ($1, 'Primer encuentro del club', 'presencial', $2, $3, 5, $4) returning id`, [club, enHoras(96), enHoras(47), lugar]);
    for (const p of ['ana', 'admin', 'dani'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await db.query(`update eventos set inicia_en = now() + interval '10 minutes', cierra_en = now() + interval '10 minutes' - interval '24 hours' where id = $1`, [ganas]);
    await como('admin', 'insert into llegadas (evento_id) values ($1)', [ganas]);
    await expect(como('admin', 'insert into miembros (comunidad_id) values ($1)', [club])).rejects.toThrow(/row-level security/);
  });

  it('solo quien organiza la da, y solo a quien llegó', async () => {
    await expect(como('beto', 'insert into bienvenidas (evento_id, perfil_id) values ($1, $2)', [ganas, PERSONAS.admin])).rejects.toThrow(/row-level security/);
    await expect(como('ana', 'insert into bienvenidas (evento_id, perfil_id) values ($1, $2)', [ganas, PERSONAS.dani])).rejects.toThrow(/row-level security/);
    await expect(como('ana', 'insert into bienvenidas (evento_id, perfil_id, dada_por) values ($1, $2, $3)', [ganas, PERSONAS.admin, PERSONAS.beto])).rejects.toThrow(/permission denied/);
  });

  it('al darla, la persona queda como miembro aunque la comunidad sea "Al primer encuentro", y le llega un aviso', async () => {
    await como('ana', 'insert into bienvenidas (evento_id, perfil_id) values ($1, $2)', [ganas, PERSONAS.admin]);
    expect(await como('admin', 'select perfil_id from miembros where comunidad_id = $1 and perfil_id = $2', [club, PERSONAS.admin])).toHaveLength(1);
    expect(await como('admin', `select tipo from avisos where evento_id = $1 and tipo = 'bienvenida'`, [ganas])).toEqual([{ tipo: 'bienvenida' }]);
  });

  it('la ven la persona y quien organiza; nadie más', async () => {
    expect(await como('admin', 'select perfil_id from bienvenidas where evento_id = $1', [ganas])).toHaveLength(1);
    expect(await como('ana', 'select perfil_id from bienvenidas where evento_id = $1', [ganas])).toHaveLength(1);
    expect(await como('beto', 'select perfil_id from bienvenidas where evento_id = $1', [ganas])).toHaveLength(0);
  });
});

describe('quién ve quién va', () => {
  let club: string;
  let antes: string;
  let ahora: string;

  it('prepara dos ganas seguidas de una comunidad: Dani fue a las primeras; Eli llega nueva a las segundas', async () => {
    [{ id: club }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo) values ('club-quien-va', 'Club quién va', 'abierta') returning id`);
    for (const p of ['beto', 'caro', 'dani', 'eli'] as const) await como(p, 'insert into miembros (comunidad_id) values ($1)', [club]);
    const ganas = `insert into eventos (comunidad_id, titulo, modalidad, inicia_en, cierra_en, minimo) values ($1, $2, 'virtual', $3, $4, 5) returning id`;
    [{ id: antes }] = await como<{ id: string }>('ana', ganas, [club, 'Primeras', enHoras(48), enHoras(46)]);
    [{ id: ahora }] = await como<{ id: string }>('ana', ganas, [club, 'Segundas', enHoras(96), enHoras(94)]);
    await como('dani', 'insert into inscripciones (evento_id) values ($1)', [antes]);
    for (const p of ['dani', 'eli'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ahora]);
  });

  it('quien no va no lee quién va, ni con una consulta directa a la base', async () => {
    expect(await como('beto', 'select perfil_id from inscripciones where evento_id = $1', [ahora])).toEqual([]);
    expect(await como('beto', 'select evento_id from inscripciones where perfil_id = $1 and evento_id = any ($2)', [PERSONAS.dani, [antes, ahora]])).toEqual([]);
    expect(await como('beto', 'select inscritos from eventos_resumen where id = $1', [ahora])).toEqual([{ inscritos: 2 }]);
  });

  it('quien va, quien organiza y el admin sí ven quién va', async () => {
    expect(await como('eli', 'select perfil_id from inscripciones where evento_id = $1', [ahora])).toHaveLength(2);
    expect(await como('ana', 'select perfil_id from inscripciones where evento_id = $1', [ahora])).toHaveLength(2);
    expect(await como('admin', 'select perfil_id from inscripciones where evento_id = $1', [ahora])).toHaveLength(2);
  });

  it('ir a unas ganas no deja ver quién va a otras', async () => {
    expect(await como('eli', 'select perfil_id from inscripciones where evento_id = $1', [antes])).toEqual([]);
    expect(await como('eli', 'select evento_id from inscripciones where perfil_id = $1 and evento_id = any ($2)', [PERSONAS.dani, [antes, ahora]])).toEqual([{ evento_id: ahora }]);
  });

  it('"Primera vez" lo calcula la base y solo para quien ya ve a los inscritos', async () => {
    expect(await como('ana', 'select primeras_veces($1) as id', [ahora])).toEqual([{ id: PERSONAS.eli }]);
    expect(await como('eli', 'select primeras_veces($1) as id', [ahora])).toEqual([{ id: PERSONAS.eli }]);
    expect(await como('beto', 'select primeras_veces($1) as id', [ahora])).toEqual([]);
    await expect(sinSesion(`select primeras_veces('${ahora}')`)).rejects.toThrow(/permission denied/);
  });
});

describe('"Te invitó Ana"', () => {
  let ganas: string;

  it('quien ya va crea su código; quien no va, no', async () => {
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
      values ('Repaso con invitación', 'virtual', $1, $2, 5) returning id`, [enHoras(72), enHoras(70)]);
    await como('beto', 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await como('beto', `insert into invitaciones (codigo, evento_id) values ('abcd2345', $1)`, [ganas]);
    await expect(como('caro', `insert into invitaciones (codigo, evento_id) values ('zzzz9999', $1)`, [ganas])).rejects.toThrow(/row-level security/);
    expect(await como('caro', 'select codigo from invitaciones')).toEqual([]);
  });

  it('el enlace dice solo "Beto B."… y solo si el código es bueno y Beto sigue apuntado', async () => {
    const [{ quien }] = await como<{ quien: string | null }>('caro', `select quien_invita('abcd2345', $1) as quien`, [ganas]);
    expect(quien).toMatch(/^\S+( \S\.)?$/);
    expect(await como('caro', `select quien_invita('noexiste', $1) as quien`, [ganas])).toEqual([{ quien: null }]);
  });

  it('al sumarse con el código queda quién invitó; con uno inventado, no', async () => {
    await como('caro', 'insert into inscripciones (evento_id, invitado_por) values ($1, $2)', [ganas, PERSONAS.beto]);
    await como('dani', 'insert into inscripciones (evento_id, invitado_por) values ($1, $2)', [ganas, PERSONAS.eli]);
    const filas = await db.query<{ perfil_id: string; invitado_por: string | null }>('select perfil_id, invitado_por from inscripciones where evento_id = $1 order by creada', [ganas]);
    expect(filas.rows.find((f) => f.perfil_id === PERSONAS.caro)?.invitado_por).toBe(PERSONAS.beto);
    expect(filas.rows.find((f) => f.perfil_id === PERSONAS.dani)?.invitado_por).toBeNull();
  });

  it('nadie lee quién invitó a quién desde la app', async () => {
    await expect(como('beto', 'select invitado_por from inscripciones where evento_id = $1', [ganas])).rejects.toThrow(/permission denied/);
    expect(await como('beto', 'select perfil_id from inscripciones where evento_id = $1', [ganas])).toHaveLength(3);
  });

  it('a quien invitó le llega el aviso, y los dos ven "Van juntos"', async () => {
    expect(await como('beto', `select tipo, sobre_perfil from avisos where evento_id = $1 and tipo = 'por_tu_invitacion'`, [ganas]))
      .toEqual([{ tipo: 'por_tu_invitacion', sobre_perfil: PERSONAS.caro }]);
    const deBeto = await como<{ nombre: string }>('beto', 'select nombre from van_juntos($1)', [[ganas]]);
    const deCaro = await como<{ nombre: string }>('caro', 'select nombre from van_juntos($1)', [[ganas]]);
    expect(deBeto).toHaveLength(1);
    expect(deCaro).toHaveLength(1);
    expect(await como('dani', 'select nombre from van_juntos($1)', [[ganas]])).toEqual([]);
  });

  it('si quien invitó se sale, el enlace ya no dice nada', async () => {
    await como('beto', 'delete from inscripciones where evento_id = $1', [ganas]);
    expect(await como('eli', `select quien_invita('abcd2345', $1) as quien`, [ganas])).toEqual([{ quien: null }]);
    expect(await como('caro', 'select nombre from van_juntos($1)', [[ganas]])).toEqual([]);
  });

  it('el nombre siempre sale con inicial, nunca completo', async () => {
    expect(await como('ana', `select nombre_con_inicial('  Ana   María Pérez ') as n`)).toEqual([{ n: 'Ana P.' }]);
    expect(await como('ana', `select nombre_con_inicial('Cata') as n`)).toEqual([{ n: 'Cata' }]);
  });
});

describe('ver las ganas antes de pedir cuenta', () => {
  let ganas: string;

  it('sin cuenta se ve solo la vista previa: qué, día, zona, comunidad, cuántos faltan y quién invita', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id, lugar)
      values ('Ajedrez para mirar', 'presencial', $1, $2, 5, $3, 'Mesa del fondo') returning id`, [enHoras(96), enHoras(47), lugar]);
    await como('beto', 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await como('beto', `insert into invitaciones (codigo, evento_id) values ('mira2345', $1)`, [ganas]);
    const [vista] = await sinSesion(`select * from vista_publica_ganas('${ganas}', 'mira2345')`) as Record<string, unknown>[];
    expect(Object.keys(vista).sort()).toEqual(['area', 'comunidad', 'dia', 'invita', 'minimo', 'modalidad', 'titulo', 'van', 'zona']);
    expect(vista).toMatchObject({ titulo: 'Ajedrez para mirar', zona: 'Zona 10', minimo: 5, van: 1, modalidad: 'presencial' });
    expect(vista.invita).toMatch(/^\S+/);
  });

  it('sin cuenta no se toca nada más', async () => {
    await expect(sinSesion('select titulo from eventos')).rejects.toThrow(/permission denied/);
    await expect(sinSesion('select perfil_id from inscripciones')).rejects.toThrow(/permission denied/);
  });

  it('no muestra ganas canceladas, en revisión ni que ya empezaron', async () => {
    await como('ana', `select cancelar_ganas($1, 'no_puedo')`, [ganas]);
    expect(await sinSesion(`select titulo from vista_publica_ganas('${ganas}', null)`)).toEqual([]);
    expect(await sinSesion(`select titulo from vista_publica_ganas('00000000-0000-0000-0000-000000000000', null)`)).toEqual([]);
  });

  it('las de estudiantes no muestran nada sin cuenta (tampoco en la imagen del enlace)', async () => {
    const [feria] = await como<{ id: string }>('caro', `select id from eventos where publico = 'estudiantes' and titulo = 'Feria de ciencias'`);
    expect(await sinSesion(`select titulo from vista_publica_ganas('${feria.id}', null)`)).toEqual([]);
  });
});

describe('resultados de cada encuentro', () => {
  let ganas: string;

  it('cuadran los números: 5 sumados, 3 llegaron, 2 verificados', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Ajedrez con resultados', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    for (const p of ['ana', 'beto', 'caro', 'dani', 'eli'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await db.query(`update eventos set inicia_en = now() + interval '10 minutes', cierra_en = now() + interval '10 minutes' - interval '24 hours' where id = $1`, [ganas]);
    await como('beto', 'insert into llegadas (evento_id, verificada) values ($1, true)', [ganas]);
    await como('caro', 'insert into llegadas (evento_id, verificada) values ($1, true)', [ganas]);
    await como('dani', 'insert into llegadas (evento_id) values ($1)', [ganas]);
    await db.query(`update eventos set inicia_en = now() - interval '3 hours', cierra_en = now() - interval '27 hours' where id = $1`, [ganas]);
    expect(await como('ana', 'select se_armo, sumados, llegaron, llegaron_verificados from resultados_eventos where evento_id = $1', [ganas]))
      .toEqual([{ se_armo: true, sumados: 5, llegaron: 3, llegaron_verificados: 2 }]);
  });

  it('quien no organiza no ve nada; el admin ve todo', async () => {
    expect(await como('caro', 'select evento_id from resultados_eventos where evento_id = $1', [ganas])).toEqual([]);
    expect(await como('admin', 'select evento_id from resultados_eventos where evento_id = $1', [ganas])).toHaveLength(1);
    await expect(sinSesion('select evento_id from resultados_eventos')).rejects.toThrow(/permission denied/);
  });
});

describe('seña para encontrarse', () => {
  let ganas: string;
  const mover = (desde: string) =>
    db.query(`update eventos set inicia_en = now() + interval '${desde}', cierra_en = now() + interval '${desde}' - interval '24 hours' where id = $1`, [ganas]);

  it('quien se sumó pone su seña; quien no, no', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Ajedrez con seña', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    for (const p of ['ana', 'beto', 'caro'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await como('beto', `insert into senas (evento_id, texto) values ($1, 'camisa roja')`, [ganas]);
    await expect(como('dani', `insert into senas (evento_id, texto) values ($1, 'gorra azul')`, [ganas])).rejects.toThrow(/row-level security/);
    await expect(como('caro', `insert into senas (evento_id, perfil_id, texto) values ($1, $2, 'otra')`, [ganas, PERSONAS.beto])).rejects.toThrow(/permission denied/);
  });

  it('lejos de la hora, cada quien ve solo la suya', async () => {
    expect(await como('beto', 'select texto from senas where evento_id = $1', [ganas])).toEqual([{ texto: 'camisa roja' }]);
    expect(await como('caro', 'select texto from senas where evento_id = $1', [ganas])).toEqual([]);
  });

  it('cerca de la hora la ven quienes se sumaron; nadie más', async () => {
    await mover('90 minutes');
    expect(await como('caro', 'select texto from senas where evento_id = $1', [ganas])).toEqual([{ texto: 'camisa roja' }]);
    expect(await como('dani', 'select texto from senas where evento_id = $1', [ganas])).toEqual([]);
    await mover('-4 hours');
    expect(await como('caro', 'select texto from senas where evento_id = $1', [ganas])).toEqual([]);
  });

  it('cada quien cambia y quita solo la suya', async () => {
    await como('caro', `update senas set texto = 'otra cosa' where evento_id = $1`, [ganas]);
    expect(await como('beto', 'select texto from senas where evento_id = $1', [ganas])).toEqual([{ texto: 'camisa roja' }]);
    await como('beto', 'delete from senas where evento_id = $1', [ganas]);
    expect(await como('beto', 'select texto from senas where evento_id = $1', [ganas])).toEqual([]);
  });
});

describe('¿Todo bien?', () => {
  let ganas: string;

  it('antes de empezar nadie contesta', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id, proposito)
      values ('Caminata con café', 'presencial', $1, $2, 5, $3, 'Caminar y platicar un rato, para quienes trabajan cerca.') returning id`, [enHoras(72), enHoras(47), lugar]);
    await db.query(`update eventos set revision = 'aprobada' where id = $1`, [ganas]);
    await como('beto', 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await expect(como('beto', 'insert into todo_bien (evento_id, bien) values ($1, true)', [ganas])).rejects.toThrow(/row-level security/);
  });

  it('ya empezadas, contesta quien iba; quien no iba, no', async () => {
    await db.query(`update eventos set inicia_en = now() - interval '30 minutes', cierra_en = now() - interval '30 minutes' - interval '24 hours' where id = $1`, [ganas]);
    await como('beto', `insert into todo_bien (evento_id, bien, detalle) values ($1, false, 'Alguien insistió en pedirme el número.')`, [ganas]);
    await expect(como('caro', 'insert into todo_bien (evento_id, bien) values ($1, true)', [ganas])).rejects.toThrow(/row-level security/);
    await como('ana', 'insert into todo_bien (evento_id, bien) values ($1, true)', [ganas]);
  });

  it('lo ven la persona y el equipo de DORA; quien organiza, no', async () => {
    expect(await como('beto', 'select bien from todo_bien where evento_id = $1', [ganas])).toEqual([{ bien: false }]);
    expect(await como('ana', 'select perfil_id from todo_bien where evento_id = $1', [ganas])).toEqual([{ perfil_id: PERSONAS.ana }]);
    expect(await como('admin', 'select perfil_id from todo_bien where evento_id = $1', [ganas])).toHaveLength(2);
  });

  it('"Algo no estuvo bien" le avisa al equipo de DORA, sin el detalle', async () => {
    expect(await como('admin', `select tipo, sobre_perfil from avisos where evento_id = $1 and tipo = 'algo_no_bien'`, [ganas]))
      .toEqual([{ tipo: 'algo_no_bien', sobre_perfil: null }]);
    expect(await como('ana', `select tipo from avisos where evento_id = $1 and tipo = 'algo_no_bien'`, [ganas])).toEqual([]);
  });

  it('cada quien cambia solo lo suyo, y nadie escribe por otra persona', async () => {
    await como('beto', 'update todo_bien set bien = true, detalle = null where evento_id = $1', [ganas]);
    await como('ana', 'update todo_bien set bien = false where evento_id = $1 and perfil_id = $2', [ganas, PERSONAS.beto]);
    expect(await como('beto', 'select bien from todo_bien where evento_id = $1', [ganas])).toEqual([{ bien: true }]);
    await expect(como('ana', 'insert into todo_bien (evento_id, perfil_id, bien) values ($1, $2, true)', [ganas, PERSONAS.caro])).rejects.toThrow(/permission denied/);
  });

  it('pasados 7 días de que terminaron, ya no se contesta', async () => {
    await db.query(`update eventos set inicia_en = now() - interval '9 days', cierra_en = now() - interval '10 days' where id = $1`, [ganas]);
    await expect(como('beto', 'update todo_bien set bien = false where evento_id = $1', [ganas])).rejects.toThrow(/row-level security/);
  });
});

describe('"Otra vez": volver a tirar unas ganas', () => {
  let antes: string;

  it('a quienes dijeron "Yo también" les llega el aviso; a quien organiza, no', async () => {
    [{ id: antes }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
      values ('Repaso de cálculo', 'virtual', $1, $2, 5) returning id`, [enHoras(72), enHoras(70)]);
    for (const p of ['ana', 'beto', 'caro'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [antes]);
    const [{ id: nuevas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, viene_de)
      values ('Repaso de cálculo', 'virtual', $1, $2, 5, $3) returning id`, [enHoras(240), enHoras(238), antes]);
    expect(await como('beto', `select tipo from avisos where evento_id = $1`, [nuevas])).toEqual([{ tipo: 'otra_vez' }]);
    expect(await como('caro', `select tipo from avisos where evento_id = $1`, [nuevas])).toEqual([{ tipo: 'otra_vez' }]);
    expect(await como('ana', `select tipo from avisos where evento_id = $1`, [nuevas])).toEqual([]);
  });

  it('viene_de solo vale con ganas propias', async () => {
    const [{ id, viene_de }] = await como<{ id: string; viene_de: string | null }>('dani', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, viene_de)
      values ('Copia ajena', 'virtual', $1, $2, 5, $3) returning id, viene_de`, [enHoras(240), enHoras(238), antes]);
    expect(viene_de).toBeNull();
    expect(await como('beto', `select tipo from avisos where evento_id = $1`, [id])).toEqual([]);
  });
});

describe('"¿Cuánto gasto?": el costo de unas ganas', () => {
  let ganas: string;

  it('quien arma las ganas pone uno de los 3 costos y todos lo leen', async () => {
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, costo)
      values ('Café y ajedrez', 'virtual', $1, $2, 5, 'medio') returning id`, [enHoras(72), enHoras(70)]);
    expect(await como('beto', 'select costo from eventos where id = $1', [ganas])).toEqual([{ costo: 'medio' }]);
    expect(await como('beto', 'select costo from eventos_resumen where id = $1', [ganas])).toEqual([{ costo: 'medio' }]);
  });

  it('un valor fuera de los 3 falla', async () => {
    await expect(como('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, costo)
      values ('Cena', 'virtual', $1, $2, 5, 'caro') returning id`, [enHoras(72), enHoras(70)])).rejects.toThrow(/check constraint/);
  });

  it('nadie lo cambia después: ni otra persona ni quien organiza', async () => {
    await expect(como('beto', `update eventos set costo = 'gratis' where id = $1`, [ganas])).rejects.toThrow(/permission denied/);
    await expect(como('ana', `update eventos set costo = 'gratis' where id = $1`, [ganas])).rejects.toThrow(/permission denied/);
  });

  it('las ganas viejas, sin costo, se siguen leyendo', async () => {
    const [{ id }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
      values ('De antes', 'virtual', $1, $2, 5) returning id`, [enHoras(72), enHoras(70)]);
    expect(await como('beto', 'select costo from eventos where id = $1', [id])).toEqual([{ costo: null }]);
  });
});

describe('editar unas ganas', () => {
  let ganas: string;

  it('quien organiza cambia el nombre y la descripción', async () => {
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
      values ('Club de lectura', 'virtual', $1, $2, 5) returning id`, [enHoras(72), enHoras(70)]);
    await como('beto', 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    const editadas = await como('ana', `update eventos set titulo = 'Club de lectura: Rayuela', descripcion = 'Traé el libro'
      where id = $1 returning titulo, descripcion`, [ganas]);
    expect(editadas).toEqual([{ titulo: 'Club de lectura: Rayuela', descripcion: 'Traé el libro' }]);
    expect(await como('beto', 'select titulo from eventos where id = $1', [ganas])).toEqual([{ titulo: 'Club de lectura: Rayuela' }]);
  });

  it('otra persona apuntada no puede', async () => {
    expect(await como('beto', `update eventos set descripcion = 'Cambiado' where id = $1 returning id`, [ganas])).toEqual([]);
    expect(await como('ana', 'select descripcion from eventos where id = $1', [ganas])).toEqual([{ descripcion: 'Traé el libro' }]);
  });

  it('nadie cambia la fecha, el lugar ni el mínimo', async () => {
    for (const cambio of [`inicia_en = now() + interval '9 days'`, `cierra_en = now() + interval '8 days'`, 'duracion_min = 180',
      `lugar = 'Otro lado'`, 'lugar_id = null', 'minimo = 2']) {
      await expect(como('ana', `update eventos set ${cambio} where id = $1`, [ganas]), cambio).rejects.toThrow(/permission denied/);
    }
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

  it('solo se reporta lo que se ve, y nunca lo propio', async () => {
    const [{ id: colegio }] = await como<{ id: string }>('ana', `select id from comunidades where slug = 'liceo-prueba'`);
    const [{ id: interno }] = await como<{ id: string }>('caro', `insert into publicaciones (comunidad_id, texto, alcance) values ($1, 'Otro aviso interno', 'comunidad') returning id`, [colegio]);
    await expect(como('dani', `insert into reportes (objeto_tipo, objeto_id, motivo) values ('publicacion', $1, 'Spam')`, [interno])).rejects.toThrow(/row-level security/);
    await expect(como('caro', `insert into reportes (objeto_tipo, objeto_id, motivo) values ('publicacion', $1, 'Spam')`, [interno])).rejects.toThrow(/row-level security/);
  });

  it('con 3 personas que la reportan, se oculta; quien la escribió y el admin la siguen viendo', async () => {
    const [{ id }] = await como<{ id: string }>('ana', `insert into publicaciones (texto) values ('Vendo cursos baratos') returning id`);
    for (const p of ['beto', 'caro'] as const) await como(p, `insert into reportes (objeto_tipo, objeto_id, motivo) values ('publicacion', $1, 'Venta')`, [id]);
    // La misma persona reportando dos veces no cuenta doble.
    await como('caro', `insert into reportes (objeto_tipo, objeto_id, motivo) values ('publicacion', $1, 'Venta')`, [id]);
    expect(await como('eli', 'select id from publicaciones where id = $1', [id])).toHaveLength(1);
    await como('dani', `insert into reportes (objeto_tipo, objeto_id, motivo) values ('publicacion', $1, 'Spam')`, [id]);
    expect(await como('eli', 'select id from publicaciones where id = $1', [id])).toHaveLength(0);
    expect(await como('ana', 'select oculta from publicaciones where id = $1', [id])).toEqual([{ oculta: true }]);
    expect(await como('admin', 'select oculta from publicaciones where id = $1', [id])).toEqual([{ oculta: true }]);
  });

  it('el admin la deja o la oculta, y cierra sus reportes; nadie más puede', async () => {
    const [{ id }] = await como<{ id: string }>('admin', `select id from publicaciones where texto = 'Vendo cursos baratos'`);
    await expect(como('ana', 'select resolver_reporte($1, false)', [id])).rejects.toThrow(/Solo un admin/);
    await expect(como('ana', 'update publicaciones set oculta = false where id = $1', [id])).rejects.toThrow(/permission denied/);
    await como('admin', 'select resolver_reporte($1, false)', [id]);
    expect(await como('eli', 'select id from publicaciones where id = $1', [id])).toHaveLength(1);
    expect(await como('admin', `select id from reportes where objeto_id = $1 and not resuelto`, [id])).toEqual([]);
  });

  it('quien creó la comunidad oculta lo ajeno de su muro; nadie más, y nunca lo propio', async () => {
    const [{ id: club }] = await como<{ id: string }>('ana', `select id from comunidades where slug = 'club-invitacion'`);
    const [{ id }] = await como<{ id: string }>('caro', `insert into publicaciones (comunidad_id, texto, alcance) values ($1, 'Promo de mi tienda', 'comunidad') returning id`, [club]);
    await expect(como('dani', 'select ocultar_publicacion($1)', [id])).rejects.toThrow(/Solo quien creó/);
    await expect(como('caro', 'select ocultar_publicacion($1)', [id])).rejects.toThrow(/Lo tuyo/);
    await como('ana', 'select ocultar_publicacion($1)', [id]);
    expect(await como('dani', 'select id from publicaciones where id = $1', [id])).toEqual([]);
    expect(await como('caro', 'select oculta from publicaciones where id = $1', [id])).toEqual([{ oculta: true }]);
  });

  it('hasta 10 publicaciones por hora por persona', async () => {
    const [{ n }] = await como<{ n: number }>('eli', `select count(*)::int as n from publicaciones where autor_id = $1 and creada > now() - interval '1 hour'`, [PERSONAS.eli]);
    for (let i = n; i < 10; i++) await como('eli', `insert into publicaciones (texto) values ($1)`, [`Nota ${i}`]);
    await expect(como('eli', `insert into publicaciones (texto) values ('Una más')`)).rejects.toThrow(/10 publicaciones en una hora/);
  });
});

describe('recuerdos del encuentro', () => {
  let ganas: string;
  const ruta = (p: Persona, n: number) => `${ganas}/${PERSONAS[p]}/foto${n}.jpg`;
  const subir = (p: Persona, n: number) => como(p, 'insert into recuerdos (evento_id, ruta) values ($1, $2)', [ganas, ruta(p, n)]);
  const subirArchivo = (p: Persona, n: number) => como(p, `insert into storage.objects (bucket_id, name) values ('recuerdos', $1)`, [ruta(p, n)]);
  const terminadasHace = (horas: number) =>
    db.query(`update eventos set inicia_en = now() - make_interval(hours => $1) - interval '1 hour', duracion_min = 60,
      cierra_en = now() - make_interval(hours => $1) - interval '25 hours' where id = $2`, [horas, ganas]);

  it('prepara unas ganas donde Beto llegó, Caro solo se apuntó y Dani no', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ganas }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Fotos del ajedrez', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    for (const p of ['beto', 'caro'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ganas]);
    await db.query(`update eventos set inicia_en = now() + interval '10 minutes', cierra_en = now() + interval '10 minutes' - interval '24 hours' where id = $1`, [ganas]);
    await como('beto', 'insert into llegadas (evento_id) values ($1)', [ganas]);
  });

  it('antes de que terminen, nadie sube', async () => {
    await expect(subir('beto', 1)).rejects.toThrow(/row-level security/);
    await expect(subirArchivo('beto', 1)).rejects.toThrow(/row-level security/);
  });

  it('ya terminadas, quien llegó sube hasta 3; la 4.ª falla', async () => {
    await terminadasHace(2);
    await expect(como('beto', 'insert into recuerdos (evento_id, ruta) values ($1, $2)', [ganas, `${ganas}/${PERSONAS.caro}/x.jpg`])).rejects.toThrow(/recuerdos_ruta_propia/);
    for (const n of [1, 2, 3]) {
      await subirArchivo('beto', n);
      await subir('beto', n);
    }
    await expect(subir('beto', 4)).rejects.toThrow(/row-level security/);
    await expect(subirArchivo('beto', 4)).rejects.toThrow(/row-level security/);
  });

  it('con la primera foto, a quienes se apuntaron y a quien organiza les llega un solo aviso; a quien la subió, no', async () => {
    const avisos = (p: Persona) => como(p, `select tipo from avisos where evento_id = $1 and tipo = 'primer_recuerdo'`, [ganas]);
    expect(await avisos('caro')).toEqual([{ tipo: 'primer_recuerdo' }]);
    expect(await avisos('ana')).toEqual([{ tipo: 'primer_recuerdo' }]);
    expect(await avisos('beto')).toHaveLength(0);
    expect(await avisos('dani')).toHaveLength(0);
  });

  it('quien no llegó no sube, ni en la carpeta de otra persona', async () => {
    await expect(subir('caro', 1)).rejects.toThrow(/row-level security/);
    await expect(como('caro', `insert into storage.objects (bucket_id, name) values ('recuerdos', $1)`, [`${ganas}/${PERSONAS.beto}/otra.jpg`])).rejects.toThrow(/row-level security/);
  });

  it('las ven quienes se apuntaron y quien organiza; nadie más', async () => {
    const ver = (p: Persona) => como(p, 'select ruta from recuerdos where evento_id = $1', [ganas]);
    const verArchivos = (p: Persona) => como(p, `select name from storage.objects where bucket_id = 'recuerdos'`);
    expect(await ver('caro')).toHaveLength(3);
    expect(await ver('ana')).toHaveLength(3);
    expect(await verArchivos('caro')).toHaveLength(3);
    expect(await ver('dani')).toHaveLength(0);
    expect(await verArchivos('dani')).toHaveLength(0);
    await expect(sinSesion('select ruta from recuerdos')).rejects.toThrow(/permission denied/);
  });

  it('después de 7 días ya no se sube', async () => {
    await como('beto', 'delete from recuerdos where ruta = $1', [ruta('beto', 3)]);
    await terminadasHace(7 * 24 + 1);
    await expect(subir('beto', 3)).rejects.toThrow(/row-level security/);
  });

  it('en ganas de una comunidad de institución, nunca', async () => {
    const [{ id: colegio }] = await como<{ id: string }>('admin', `select id from comunidades where slug = 'liceo-prueba'`);
    await db.query('update eventos set comunidad_id = $1 where id = $2', [colegio, ganas]);
    await terminadasHace(2);
    await expect(subir('beto', 3)).rejects.toThrow(/row-level security/);
    await db.query('update eventos set comunidad_id = null where id = $1', [ganas]);
  });

  it('con 3 personas que lo reportan, se oculta; quien lo subió y el admin lo siguen viendo', async () => {
    const [{ id }] = await como<{ id: string }>('beto', 'select id from recuerdos where ruta = $1', [ruta('beto', 1)]);
    const reportar = (p: Persona) => como(p, `insert into reportes (objeto_tipo, objeto_id, motivo) values ('recuerdo', $1, 'No debería estar aquí')`, [id]);
    await expect(reportar('beto')).rejects.toThrow(/row-level security/);
    await expect(reportar('dani')).rejects.toThrow(/row-level security/);
    await reportar('caro');
    await reportar('ana');
    const ocultaPara = async (p: Persona) => (await como(p, 'select id from recuerdos where id = $1', [id])).length === 0;
    expect(await ocultaPara('caro')).toBe(false);
    await reportar('admin');
    expect(await ocultaPara('caro')).toBe(true);
    expect(await ocultaPara('beto')).toBe(false);
    expect(await ocultaPara('admin')).toBe(false);
  });
});

describe('tu zona (solo la ves vos)', () => {
  const guardar = (p: Persona, zona: string) =>
    como(p, `insert into zonas_de_perfil (perfil_id, zona) values ($1, $2) on conflict (perfil_id) do update set zona = excluded.zona`, [PERSONAS[p], zona]);

  it('solo zonas de la lista', async () => {
    await expect(guardar('ana', 'Mi casa, 5a calle')).rejects.toThrow(/zonas_de_perfil_zona_valida/);
    await guardar('ana', 'Zona 10');
    await guardar('ana', 'Mixco');
    expect(await como('ana', 'select zona from zonas_de_perfil')).toEqual([{ zona: 'Mixco' }]);
  });

  it('al agregarla solo van perfil_id y zona (por eso datos/ no usa upsert con actualizado)', async () => {
    await expect(como('beto', `insert into zonas_de_perfil (perfil_id, zona, actualizado) values ($1, 'Zona 2', now())`, [PERSONAS.beto]))
      .rejects.toThrow(/permission denied/);
    expect(await como('beto', `update zonas_de_perfil set zona = 'Zona 2', actualizado = now() where perfil_id = $1 returning zona`, [PERSONAS.beto])).toEqual([]);
  });

  it('nadie pone ni cambia la zona de otra persona', async () => {
    await expect(como('beto', `insert into zonas_de_perfil (perfil_id, zona) values ($1, 'Zona 1')`, [PERSONAS.ana])).rejects.toThrow(/row-level security/);
    expect(await como('beto', `update zonas_de_perfil set zona = 'Zona 1' where perfil_id = $1 returning perfil_id`, [PERSONAS.ana])).toHaveLength(0);
    expect(await como('beto', `delete from zonas_de_perfil where perfil_id = $1 returning perfil_id`, [PERSONAS.ana])).toHaveLength(0);
  });

  it('la zona de otra persona no se ve, ni sin sesión', async () => {
    expect(await como('beto', 'select * from zonas_de_perfil')).toEqual([]);
    await expect(sinSesion('select * from zonas_de_perfil')).rejects.toThrow(/permission denied/);
  });

  it('quitar la zona es borrar tu fila', async () => {
    expect(await como('ana', 'delete from zonas_de_perfil where perfil_id = $1 returning zona', [PERSONAS.ana])).toEqual([{ zona: 'Mixco' }]);
  });
});

describe('¿Seguís yendo? (el día antes)', () => {
  let presencial: string;
  let virtual: string;
  const avisos = (p: Persona, tipo: string, ev = presencial) =>
    como<{ n: number }>(p, 'select count(*)::int as n from avisos where evento_id = $1 and tipo = $2', [ev, tipo]).then(([f]) => f.n);
  const cancelar = (p: Persona) => como(p, 'delete from inscripciones where evento_id = $1 and perfil_id = $2', [presencial, PERSONAS[p]]);

  it('prepara un presencial con 6 apuntados y unas ganas en línea, las dos para mañana', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: presencial }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Ajedrez de mañana', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    [{ id: virtual }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
      values ('Repaso en línea de mañana', 'virtual', $1, $2, 5) returning id`, [enHoras(96), enHoras(47)]);
    for (const p of ['ana', 'beto', 'caro', 'dani', 'eli', 'admin'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [presencial]);
    for (const p of ['ana', 'beto'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [virtual]);
    await db.query(`update eventos set inicia_en = now() + interval '24 hours', cierra_en = now(), revision = 'aprobada' where id in ($1, $2)`, [presencial, virtual]);
  });

  it('pedir confirmaciones dos veces crea un solo aviso por persona; el encuentro en línea no recibe', async () => {
    await como('beto', 'select pedir_confirmaciones()');
    await como('caro', 'select pedir_confirmaciones()');
    for (const p of ['ana', 'beto', 'caro', 'admin'] as const) expect(await avisos(p, 'seguis_yendo')).toBe(1);
    expect(await avisos('beto', 'seguis_yendo', virtual)).toBe(0);
    await expect(sinSesion('select pedir_confirmaciones()')).rejects.toThrow(/permission denied/);
  });

  it('cada quien confirma solo la suya, y el aviso queda resuelto', async () => {
    await como('beto', 'select confirmar_asistencia($1)', [presencial]);
    await expect(como('caro', 'select confirmar_asistencia($1)', [virtual])).rejects.toThrow(/No estás apuntada/);
    await expect(como('beto', 'update inscripciones set confirmado_en = now() where evento_id = $1 and perfil_id = $2', [presencial, PERSONAS.caro]))
      .rejects.toThrow(/permission denied/);
    const { rows } = await db.query<{ perfil_id: string }>('select perfil_id from inscripciones where evento_id = $1 and confirmado_en is not null', [presencial]);
    expect(rows).toEqual([{ perfil_id: PERSONAS.beto }]);
    expect(await como('beto', `select leido_en is not null as resuelto from avisos where evento_id = $1 and tipo = 'seguis_yendo'`, [presencial]))
      .toEqual([{ resuelto: true }]);
  });

  it('quién confirmó lo ve quien organiza; el resto, solo lo suyo', async () => {
    expect(await como('ana', 'select * from confirmaciones_de($1)', [presencial])).toHaveLength(6);
    expect(await como('caro', 'select perfil_id from confirmaciones_de($1)', [presencial])).toEqual([{ perfil_id: PERSONAS.caro }]);
  });

  it('si alguien cancela y quedan 5, no hay aviso; si quedan 4, les llega una sola vez a los 4', async () => {
    await cancelar('admin');
    expect(await avisos('ana', 'quedaron_pocos')).toBe(0);
    await cancelar('eli');
    for (const p of ['ana', 'beto', 'caro', 'dani'] as const) expect(await avisos(p, 'quedaron_pocos')).toBe(1);
    expect(await avisos('eli', 'quedaron_pocos')).toBe(0);
    await cancelar('dani');
    for (const p of ['ana', 'beto', 'caro'] as const) expect(await avisos(p, 'quedaron_pocos')).toBe(1);
  });
});

describe('registro de la fusión automática', () => {
  it('nadie de la app ve ni escribe el registro de migraciones', async () => {
    await expect(sinSesion('select archivo from dora_ci.migraciones')).rejects.toThrow(/permission denied/);
    await expect(como('admin', 'select archivo from dora_ci.migraciones')).rejects.toThrow(/permission denied/);
    await expect(como('ana', `insert into dora_ci.migraciones (archivo) values ('trampa.sql')`)).rejects.toThrow(/permission denied/);
  });

  it('el esquema interno queda descrito y sigue cerrado para la app', async () => {
    const { rows } = await db.query<{ descripcion: string }>(`select obj_description('dora_ci'::regnamespace, 'pg_namespace') as descripcion`);
    expect(rows[0].descripcion).toMatch(/fusión automática/);
    await expect(como('ana', 'select archivo from dora_ci.migraciones')).rejects.toThrow(/permission denied/);
  });
});

describe('cuaderno de la beta', () => {
  it('quien no es admin recibe error; sin sesión, ni siquiera puede llamarla', async () => {
    await expect(como('ana', 'select * from cuaderno_beta()')).rejects.toThrow(/Solo un admin/);
    await expect(sinSesion('select * from cuaderno_beta()')).rejects.toThrow(/permission denied/);
  });

  it('el admin recibe solo las 7 cantidades, sin ids ni nombres', async () => {
    const filas = await como<Record<string, number>>('admin', 'select * from cuaderno_beta()');
    expect(filas).toHaveLength(1);
    expect(Object.keys(filas[0]).sort()).toEqual(['con_cuenta', 'con_perfil', 'contestaron', 'en_ganas', 'en_ganas_armadas', 'llegaron', 'volvieron']);
    for (const n of Object.values(filas[0])) expect(Number.isInteger(n)).toBe(true);
    expect(filas[0].con_cuenta).toBeGreaterThanOrEqual(filas[0].con_perfil);
    expect(filas[0].con_perfil).toBeGreaterThanOrEqual(6);
  });
});

describe('compartir una comunidad: vista previa sin cuenta', () => {
  let comunidad: string;

  it('sin cuenta ve nombre, de qué se trata, cuántos son y quién invita; nunca quiénes son', async () => {
    [{ id: comunidad }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo, descripcion, forma_de_entrar)
      values ('para-compartir', 'Para compartir', 'abierta', 'Caminatas los domingos', 'abierta') returning id`);
    await sumarFundadores(comunidad, 'invitacion');
    await como('beto', `insert into invitaciones_comunidad (codigo, comunidad_id) values ('comp2345', $1)`, [comunidad]);
    const [vista] = await sinSesion(`select * from vista_publica_comunidad('para-compartir', 'comp2345')`) as Record<string, unknown>[];
    expect(Object.keys(vista).sort()).toEqual(['area', 'color', 'descripcion', 'forma_de_entrar', 'invita', 'miembros', 'nacio', 'nombre']);
    expect(vista).toMatchObject({ nombre: 'Para compartir', descripcion: 'Caminatas los domingos', forma_de_entrar: 'invitacion', miembros: 5, nacio: true });
    expect(vista.invita).toMatch(/^\S+( \S\.)?$/);
    const [sinCodigo] = await sinSesion(`select invita from vista_publica_comunidad('para-compartir', 'noexiste')`) as Record<string, unknown>[];
    expect(sinCodigo.invita).toBeNull();
  });

  it('una comunidad de institución no sale, ni sus ganas', async () => {
    expect(await sinSesion(`select nombre from vista_publica_comunidad('liceo-prueba', null)`)).toEqual([]);
    expect(await sinSesion(`select id from ganas_publicas_de_comunidad('liceo-prueba')`)).toEqual([]);
  });

  it('las próximas ganas salen sin lugar exacto, hora ni quiénes van', async () => {
    await como('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, comunidad_id)
      values ('Caminata para compartir', 'virtual', $1, $2, 5, $3)`, [enHoras(72), enHoras(70), comunidad]);
    const ganas = await sinSesion(`select * from ganas_publicas_de_comunidad('para-compartir')`) as Record<string, unknown>[];
    expect(ganas.map((g) => g.titulo)).toEqual(['Caminata para compartir']);
    expect(Object.keys(ganas[0]).sort()).toEqual(['dia', 'id', 'minimo', 'modalidad', 'titulo', 'van', 'zona']);
  });
});

describe('pasar la batuta: "Ahora no" a organizar', () => {
  let comunidad: string;
  const ocultar = (p: Persona) => como<{ hasta: string }>(p, 'select ocultar_invitacion_a_organizar($1) as hasta', [comunidad]);

  beforeAll(async () => {
    [{ id: comunidad }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo) values ('club-batuta', 'Club batuta', 'abierta') returning id`);
  });

  it('cada quien oculta la suya por 30 días, y dos veces deja una sola fila', async () => {
    await ocultar('beto');
    const [{ hasta }] = await ocultar('beto');
    const dias = (new Date(hasta).getTime() - Date.now()) / 86_400_000;
    expect(dias).toBeGreaterThan(29.9);
    expect(dias).toBeLessThanOrEqual(30);
    expect(await como('beto', 'select perfil_id from invitaciones_a_organizar_ocultas')).toEqual([{ perfil_id: PERSONAS.beto }]);
  });

  it('nadie lee ni cambia la de otra persona', async () => {
    expect(await como('ana', 'select * from invitaciones_a_organizar_ocultas')).toEqual([]);
    await expect(como('ana', `insert into invitaciones_a_organizar_ocultas (perfil_id, comunidad_id, hasta) values ($1, $2, now())`, [PERSONAS.beto, comunidad]))
      .rejects.toThrow(/permission denied/);
    await expect(como('ana', `update invitaciones_a_organizar_ocultas set hasta = now() where perfil_id = $1`, [PERSONAS.beto])).rejects.toThrow(/permission denied/);
    await expect(como('ana', `delete from invitaciones_a_organizar_ocultas where perfil_id = $1`, [PERSONAS.beto])).rejects.toThrow(/permission denied/);
    await expect(sinSesion('select * from invitaciones_a_organizar_ocultas')).rejects.toThrow(/permission denied/);
    await expect(sinSesion(`select ocultar_invitacion_a_organizar('${comunidad}')`)).rejects.toThrow(/permission denied/);
  });

  it('solo cuentan las llegadas verificadas de esa comunidad (la consulta de datos/)', async () => {
    const contar = () => como<{ n: number }>('beto', `select count(*)::int as n from llegadas l join eventos e on e.id = l.evento_id
      where l.perfil_id = $1 and l.verificada and e.comunidad_id = $2`, [PERSONAS.beto, comunidad]);
    expect(await contar()).toEqual([{ n: 0 }]);
  });
});

describe('mínimos según riesgo: con cuántas se arman las ganas', () => {
  let comunidad: string;
  let lugar: string;
  const minimo = async (evento: string) =>
    (await db.query<{ m: number }>('select public.minimo_efectivo($1) as m', [evento])).rows[0].m;
  /** Ganas de Ana en la comunidad, publicadas (la revisión del primer presencial se prueba aparte). */
  const ganas = async (modalidad: 'presencial' | 'virtual', extra: { minimo?: number; publico?: string } = {}) => {
    const { rows } = await db.query<{ id: string }>(`insert into eventos (comunidad_id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id, revision, publico)
      values ($1, $2, 'Ganas de prueba', $3, $4, $5, $6, $7, 'no_requiere', $8) returning id`,
    [comunidad, PERSONAS.ana, modalidad, enHoras(96), enHoras(47), extra.minimo ?? 5, modalidad === 'presencial' ? lugar : null, extra.publico ?? 'todos']);
    return rows[0].id;
  };
  const apuntar = (evento: string, ...quienes: Persona[]) =>
    Promise.all(quienes.map((p) => db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [evento, PERSONAS[p]])));
  const llegaron = (evento: string, ...quienes: Persona[]) =>
    Promise.all(quienes.map((p) => db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [evento, PERSONAS[p]])));

  beforeAll(async () => {
    [{ id: comunidad }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo) values ('minimos-riesgo', 'Mínimos según riesgo', 'abierta') returning id`);
    for (const p of ['beto', 'caro', 'dani'] as const) await como(p, 'insert into miembros (comunidad_id) values ($1)', [comunidad]);
    [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
  });

  it('virtual entre adultos: 2, y con el segundo se armó', async () => {
    const virtual = await ganas('virtual');
    expect(await minimo(virtual)).toBe(2);
    await apuntar(virtual, 'ana', 'beto');
    expect((await db.query('select inscritos, minimo_efectivo from eventos_resumen where id = $1', [virtual])).rows).toEqual([{ inscritos: 2, minimo_efectivo: 2 }]);
    expect((await db.query(`select tipo from avisos where evento_id = $1 and tipo = 'se_armo'`, [virtual])).rows.length).toBeGreaterThan(0);
  });

  it('virtual con estudiantes o de una institución: sigue en 5', async () => {
    const [{ id: liceo }] = (await db.query<{ id: string }>(`select id from comunidades where tipo = 'institucion' limit 1`)).rows;
    const { rows } = await db.query<{ id: string }>(`insert into eventos (comunidad_id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, revision)
      values ($1, $2, 'Clase virtual', 'virtual', $3, $4, 5, 'no_requiere') returning id`, [liceo, PERSONAS.ana, enHoras(96), enHoras(47)]);
    expect(await minimo(rows[0].id)).toBe(5);
  });

  it('en persona entre desconocidos: 5; con 3 que no coincidieron no se arma', async () => {
    const presencial = await ganas('presencial');
    await apuntar(presencial, 'ana', 'beto', 'caro');
    expect(await minimo(presencial)).toBe(5);
    expect((await db.query(`select 1 from avisos where evento_id = $1 and tipo = 'se_armo'`, [presencial])).rows).toEqual([]);
  });

  it('en persona con 3 que ya llegaron juntos (verificados): se arma con 3', async () => {
    const antes = await ganas('presencial');
    await apuntar(antes, 'ana', 'beto', 'caro');
    await llegaron(antes, 'ana', 'beto', 'caro');
    const otra = await ganas('presencial');
    await apuntar(otra, 'ana', 'beto', 'caro');
    expect(await minimo(otra)).toBe(3);
    expect((await db.query(`select 1 from avisos where evento_id = $1 and tipo = 'se_armo'`, [otra])).rows.length).toBeGreaterThan(0);
    // Se suma Dani, que no coincidió con nadie: vuelve a 5.
    await apuntar(otra, 'dani');
    expect(await minimo(otra)).toBe(5);
  });

  it('una llegada sin verificar no cuenta, y quien organiza puede pedir más, nunca menos', async () => {
    const antes = await ganas('presencial');
    await apuntar(antes, 'ana', 'dani');
    await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true), ($1, $3, false)', [antes, PERSONAS.ana, PERSONAS.dani]);
    const otra = await ganas('presencial');
    await apuntar(otra, 'ana', 'dani');
    expect(await minimo(otra)).toBe(5);
    expect(await minimo(await ganas('virtual', { minimo: 8 }))).toBe(8);
    await expect(ganas('virtual', { minimo: 2 })).rejects.toThrow(/eventos_minimo_nace/);
  });

  it('sin sesión nadie lo consulta, y ya_coincidieron no se llama desde afuera', async () => {
    const virtual = await ganas('virtual');
    await expect(sinSesion(`select public.minimo_efectivo('${virtual}')`)).rejects.toThrow(/permission denied/);
    await expect(como('beto', `select public.ya_coincidieron('${virtual}')`)).rejects.toThrow(/permission denied/);
  });
});

describe('redes de la comunidad y marca "Creador"', () => {
  let tenis: string;
  const redes = (p: Persona, id: string, ig: string | null, tt: string | null, web: string | null) =>
    como(p, 'select public.guardar_redes_de_comunidad($1, $2, $3, $4)', [id, ig, tt, web]);
  const leer = (id: string) => como<{ instagram: string | null; tiktok: string | null; web: string | null; de_creador: boolean }>(
    'beto', 'select instagram, tiktok, web, de_creador from comunidades_resumen where id = $1', [id]);

  it('quien la creó pone sus redes y se ven en la comunidad', async () => {
    [{ id: tenis }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo, area) values ('tenis-z10', 'Tenis zona 10', 'abierta', 'deporte') returning id`);
    await redes('ana', tenis, 'ana.gt', 'ana_gt', 'https://ana.gt');
    expect(await leer(tenis)).toEqual([{ instagram: 'ana.gt', tiktok: 'ana_gt', web: 'https://ana.gt', de_creador: false }]);
  });

  it('nadie edita las redes de una comunidad que no creó, ni con un update directo', async () => {
    await expect(redes('beto', tenis, 'trampa', null, null)).rejects.toThrow(/Solo quien creó/);
    await expect(como('ana', `update comunidades set instagram = 'otra' where id = $1`, [tenis])).rejects.toThrow(/permission denied/);
    expect((await leer(tenis))[0].instagram).toBe('ana.gt');
  });

  it('nunca un número ni WhatsApp, Telegram o Discord', async () => {
    await expect(redes('ana', tenis, null, null, 'https://wa.me/50255555555')).rejects.toThrow(/check constraint/);
    await expect(redes('ana', tenis, null, null, 'https://discord.gg/abc')).rejects.toThrow(/check constraint/);
    await expect(redes('ana', tenis, '+502 5555 5555', null, null)).rejects.toThrow(/check constraint/);
  });

  it('la marca "Creador" la pone solo DORA', async () => {
    await expect(como('ana', `update comunidades set de_creador = true where id = $1`, [tenis])).rejects.toThrow(/permission denied/);
    await expect(como('ana', 'select public.marcar_creador($1, true)', [tenis])).rejects.toThrow(/Solo DORA/);
    await como('admin', 'select public.marcar_creador($1, true)', [tenis]);
    expect((await leer(tenis))[0].de_creador).toBe(true);
  });

  it('una comunidad institucional no lleva redes ni la marca', async () => {
    const [{ id }] = await como<{ id: string }>('caro', `insert into comunidades (slug, nombre, tipo, subtipo) values ('liceo-redes', 'Liceo Redes', 'institucion', 'Colegio') returning id`);
    await expect(redes('caro', id, 'liceo', null, null)).rejects.toThrow(/Solo quien creó/);
    await expect(como('admin', 'select public.marcar_creador($1, true)', [id])).rejects.toThrow(/no lleva/);
  });

  it('sin sesión no se llama a ninguna de las dos', async () => {
    await expect(sinSesion(`select public.guardar_redes_de_comunidad('${tenis}', 'x', null, null)`)).rejects.toThrow(/permission denied/);
    await expect(sinSesion(`select public.marcar_creador('${tenis}', false)`)).rejects.toThrow(/permission denied/);
  });
});

describe('panel de la comunidad: cifras que no se inflan', () => {
  let ruta: string;
  const panel = (p: Persona, id: string) => como<{ apuntados: number; llegaron: number; volvieron: number }>(p, 'select * from panel_de_comunidad($1)', [id]);
  /** Ganas de Ana (organiza) en una comunidad, hace unas horas, con quienes se apuntaron y quienes llegaron (verificado o no). */
  const ganasPasadas = async (comunidad: string, apuntados: Persona[], llegaron: Persona[], sinVerificar: Persona[] = []) => {
    const { rows: [{ id }] } = await db.query<{ id: string }>(`insert into eventos (comunidad_id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, revision)
      values ($1, $2, 'Ganas del panel', 'virtual', $3, $4, 5, 'no_requiere') returning id`, [comunidad, PERSONAS.ana, enHoras(96), enHoras(47)]);
    for (const p of ['ana', ...apuntados] as Persona[]) await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [id, PERSONAS[p]]);
    await db.query('update eventos set inicia_en = $2, cierra_en = $3 where id = $1', [id, enHoras(-20), enHoras(-30)]);
    for (const p of ['ana', ...llegaron] as Persona[]) await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [id, PERSONAS[p]]);
    for (const p of sinVerificar) await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, false)', [id, PERSONAS[p]]);
  };

  beforeAll(async () => {
    // Todas las cuentas tienen un mes, menos la del admin, que es nueva (no cuenta).
    await db.query(`update perfiles set creado = now() - interval '30 days' where id <> $1`, [PERSONAS.admin]);
    await db.query(`update perfiles set creado = now() where id = $1`, [PERSONAS.admin]);
    [{ id: ruta }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo) values ('panel-ruta', 'Panel ruta', 'abierta') returning id`);
    const [{ id: otra }] = await como<{ id: string }>('beto', `insert into comunidades (slug, nombre, tipo) values ('panel-otra', 'Panel otra', 'abierta') returning id`);
    // Solo una comunidad que ya nació arma ganas (s62-1): las dos nacen con caro y dani.
    for (const c of [ruta, otra]) for (const p of ['caro', 'dani'] as Persona[]) await db.query('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [c, PERSONAS[p]]);
    await ganasPasadas(ruta, ['beto', 'caro', 'dani', 'eli', 'admin'], ['beto', 'caro', 'admin'], ['eli']);
    await ganasPasadas(ruta, ['beto', 'caro'], ['beto', 'caro']);
    await ganasPasadas(otra, ['dani'], ['dani']);
  });

  it('cuenta solo esa comunidad, sin quien organiza, sin cuentas nuevas ni llegadas sin verificar', async () => {
    // Apuntados: beto, caro, dani, eli (Ana organiza, el admin es nuevo). Llegaron: beto y caro (dani llegó en otra; eli sin verificar). Volvieron: beto y caro.
    expect(await panel('ana', ruta)).toEqual([{ apuntados: 4, llegaron: 2, volvieron: 2 }]);
  });

  it('un miembro que no la creó recibe error; el admin sí la ve; sin sesión, ni siquiera puede llamarla', async () => {
    await como('beto', 'insert into miembros (comunidad_id) values ($1)', [ruta]);
    await expect(panel('beto', ruta)).rejects.toThrow(/Solo quien creó/);
    expect(await panel('admin', ruta)).toHaveLength(1);
    await expect(sinSesion(`select * from panel_de_comunidad('${ruta}')`)).rejects.toThrow(/permission denied/);
  });

  it('una comunidad de institución no responde', async () => {
    const [{ id }] = await como<{ id: string }>('caro', `insert into comunidades (slug, nombre, tipo, subtipo) values ('liceo-panel', 'Liceo Panel', 'institucion', 'Colegio') returning id`);
    await expect(panel('caro', id)).rejects.toThrow(/institución no lleva panel/);
  });
});

describe('Voy en camino (s21-2)', () => {
  let ev: string;
  const avisar = (p: Persona, estado: string) => como(p, 'select avisar_en_camino($1, $2)', [ev, estado]);
  const moverHora = (intervalo: string) =>
    db.query(`update eventos set inicia_en = now() + interval '${intervalo}', cierra_en = now() - interval '2 days' where id = $1`, [ev]);

  it('prepara un presencial en 1 h: beto y caro confirmaron, dani solo se apuntó, eli no está', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ev }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Caminata de hoy', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    for (const p of ['ana', 'beto', 'caro', 'dani'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ev]);
    // Confirman antes de mover la hora: con la inscripción ya cerrada, la base no deja tocar la fila.
    await db.query(`update inscripciones set confirmado_en = now() where evento_id = $1 and perfil_id in ($2, $3)`, [ev, PERSONAS.beto, PERSONAS.caro]);
    await db.query(`update eventos set inicia_en = now() + interval '1 hour', cierra_en = now() - interval '1 day', revision = 'aprobada' where id = $1`, [ev]);
  });

  it('quien no está apuntada o no confirmó no puede avisar, ni sin sesión', async () => {
    await expect(avisar('eli', 'voy')).rejects.toThrow(/apuntada y confirmó/);
    await expect(avisar('dani', 'voy')).rejects.toThrow(/apuntada y confirmó/);
    await expect(sinSesion(`select avisar_en_camino('${ev}', 'voy')`)).rejects.toThrow(/permission denied/);
    await expect(avisar('beto', 'chisme')).rejects.toThrow(/no existe/);
  });

  it('nadie escribe la tabla directo, ni la fila de otra persona', async () => {
    await expect(como('beto', `insert into en_camino (evento_id, perfil_id, estado) values ($1, $2, 'voy')`, [ev, PERSONAS.caro]))
      .rejects.toThrow(/permission denied/);
    await expect(como('beto', `update en_camino set estado = 'perdido' where evento_id = $1`, [ev])).rejects.toThrow(/permission denied/);
  });

  it('el segundo toque reemplaza al primero: sigue 1 fila', async () => {
    await avisar('beto', 'voy');
    await avisar('beto', 'tarde');
    expect(await como('beto', 'select estado from en_camino where evento_id = $1', [ev])).toEqual([{ estado: 'tarde' }]);
    expect(await como('caro', 'select estado from en_camino where evento_id = $1', [ev])).toEqual([]);
  });

  it('"No encuentro el lugar" le deja 1 aviso a quien organiza, aunque toque dos veces', async () => {
    await avisar('caro', 'perdido');
    await avisar('caro', 'perdido');
    const filas = await como('ana', `select sobre_perfil from avisos where evento_id = $1 and tipo = 'no_encuentra_lugar'`, [ev]);
    expect(filas).toEqual([{ sobre_perfil: PERSONAS.caro }]);
    expect(await como('beto', `select 1 from avisos where evento_id = $1 and tipo = 'no_encuentra_lugar'`, [ev])).toEqual([]);
  });

  it('a quien está apuntada, solo cantidades; a quien organiza, nombres con inicial; a quien no está, nada', async () => {
    const paraBeto = await como('beto', 'select estado, cantidad, nombres from resumen_en_camino($1)', [ev]);
    expect(paraBeto).toEqual([
      { estado: 'perdido', cantidad: 1, nombres: null },
      { estado: 'tarde', cantidad: 1, nombres: null },
    ]);
    const paraAna = await como<{ nombres: string[] }>('ana', 'select nombres from resumen_en_camino($1)', [ev]);
    expect(paraAna.map((f) => f.nombres)).toHaveLength(2);
    expect(paraAna.every((f) => f.nombres.length === 1)).toBe(true);
    expect(await como('eli', 'select * from resumen_en_camino($1)', [ev])).toEqual([]);
  });

  it('fuera de la ventana no se puede: 2 h 1 min antes ni 1 h 1 min después', async () => {
    await moverHora('2 hours 1 minute');
    await expect(avisar('beto', 'voy')).rejects.toThrow(/2 h antes/);
    await moverHora('-1 hour -1 minute');
    await expect(avisar('beto', 'voy')).rejects.toThrow(/1 h después/);
    await moverHora('1 hour 59 minutes');
    await expect(avisar('beto', 'voy')).resolves.toBeDefined();
  });
});

describe('Me quiero ir (s30-1)', () => {
  let ev: string;
  const salir = (p: Persona) => como(p, 'select salir_temprano($1)', [ev]);
  const moverHora = (intervalo: string) =>
    db.query(`update eventos set inicia_en = now() + interval '${intervalo}', cierra_en = now() - interval '2 days' where id = $1`, [ev]);

  it('prepara un presencial de 60 min que empezó hace 10 min: ana organiza, beto y caro apuntados, eli no', async () => {
    const [{ id: lugar }] = await como<{ id: string }>('admin', `select id from lugares where nombre = 'Café Central'`);
    [{ id: ev }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
      values ('Café de hoy', 'presencial', $1, $2, 5, $3) returning id`, [enHoras(96), enHoras(47), lugar]);
    for (const p of ['ana', 'beto', 'caro'] as const) await como(p, 'insert into inscripciones (evento_id) values ($1)', [ev]);
    await db.query(`update eventos set inicia_en = now() - interval '10 minutes', cierra_en = now() - interval '2 days', revision = 'aprobada' where id = $1`, [ev]);
  });

  it('quien no está apuntada no puede, ni sin sesión', async () => {
    await expect(salir('eli')).rejects.toThrow(/apuntada/);
    await expect(sinSesion(`select salir_temprano('${ev}')`)).rejects.toThrow(/permission denied/);
  });

  it('nadie escribe la tabla directo', async () => {
    await expect(como('beto', 'insert into salidas_tempranas (evento_id, perfil_id) values ($1, $2)', [ev, PERSONAS.beto]))
      .rejects.toThrow(/permission denied/);
  });

  it('beto se va: él ve su salida, el equipo también; quien organiza y el grupo ven 0 filas', async () => {
    await salir('beto');
    await salir('beto');
    expect(await como('beto', 'select perfil_id from salidas_tempranas where evento_id = $1', [ev])).toEqual([{ perfil_id: PERSONAS.beto }]);
    expect(await como('admin', 'select perfil_id from salidas_tempranas where evento_id = $1', [ev])).toEqual([{ perfil_id: PERSONAS.beto }]);
    expect(await como('ana', 'select 1 from salidas_tempranas where evento_id = $1', [ev])).toEqual([]);
    expect(await como('caro', 'select 1 from salidas_tempranas where evento_id = $1', [ev])).toEqual([]);
  });

  it('fuera de la ventana no se puede: 31 min antes ni 1 min después del final', async () => {
    await moverHora('31 minutes');
    await expect(salir('caro')).rejects.toThrow(/30 min antes/);
    await moverHora('-61 minutes');
    await expect(salir('caro')).rejects.toThrow(/termina/);
    await moverHora('29 minutes');
    await expect(salir('caro')).resolves.toBeDefined();
  });

  it('en un encuentro cancelado no hay salida temprana', async () => {
    await db.query('update eventos set inicia_en = now(), cancelado = true where id = $1', [ev]);
    await expect(salir('ana')).rejects.toThrow(/no tiene salida temprana/);
  });
});

describe('Números del perfil (s17-1)', () => {
  const eventos: string[] = [];
  const numerosDe = (quien: Persona, de: Persona) =>
    como(quien, 'select encuentros, comunidades, personas, semanas_con_salida from numeros_de_perfil($1)', [PERSONAS[de]]);
  const llegar = (ev: string, p: Persona, verificada = true) =>
    db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, $3) on conflict do nothing', [ev, PERSONAS[p], verificada]);

  it('prepara 4 encuentros pasados de ana, en semanas distintas y con huecos entre ellas (llegadas de otras pruebas fuera)', async () => {
    await db.query('delete from llegadas');
    for (const semanas of [1, 3, 6, 8]) {
      const [{ id }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
        values ('Lectura', 'virtual', $1, $2, 5) returning id`, [enHoras(96), enHoras(47)]);
      await db.query(`update eventos set inicia_en = now() - make_interval(weeks => $2), cierra_en = now() - make_interval(weeks => $2, days => 1) where id = $1`, [id, semanas]);
      eventos.push(id);
    }
  });

  it('con 2 llegadas verificadas no hay cifra; una sin verificar no suma', async () => {
    await llegar(eventos[0], 'beto');
    await llegar(eventos[1], 'beto');
    await llegar(eventos[2], 'beto', false);
    expect(await numerosDe('beto', 'beto')).toEqual([{ encuentros: null, comunidades: null, personas: null, semanas_con_salida: null }]);
  });

  it('con 3 verificadas: encuentros 3, gente distinta 3 y 3 semanas aunque no sean seguidas; cualquiera con sesión lo ve', async () => {
    await llegar(eventos[3], 'beto');
    for (const p of ['ana', 'caro'] as const) await llegar(eventos[0], p);
    await llegar(eventos[1], 'caro');
    await llegar(eventos[3], 'dani');
    await llegar(eventos[3], 'eli', false);
    await llegar(eventos[2], 'eli');
    const esperado = [{ encuentros: 3, comunidades: null, personas: 3, semanas_con_salida: 3 }];
    expect(await numerosDe('beto', 'beto')).toEqual(esperado);
    expect(await numerosDe('eli', 'beto')).toEqual(esperado);
  });

  it('un encuentro cancelado no cuenta', async () => {
    await db.query('update eventos set cancelado = true where id = $1', [eventos[3]]);
    expect(await numerosDe('caro', 'beto')).toEqual([{ encuentros: null, comunidades: null, personas: null, semanas_con_salida: null }]);
    await db.query('update eventos set cancelado = false where id = $1', [eventos[3]]);
  });

  it('sin sesión no se puede', async () => {
    await expect(sinSesion(`select * from numeros_de_perfil('${PERSONAS.beto}')`)).rejects.toThrow(/permission denied/);
  });
});

describe('Mis salidas (s26-1)', () => {
  const SIN_PERFIL = '00000000-0000-0000-0000-0000000000f1';
  let salidaDeAna: string;
  const fotoDe = (p: Persona, salida: string, n: number) => `${PERSONAS[p]}/${salida}/foto-${n}.webp`;
  /** Como una cuenta con sesión pero sin perfil 18+ (como sería una de estudiante). */
  async function comoSinPerfil(sql: string) {
    await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${SIN_PERFIL}', false);`);
    try {
      return (await db.query(sql)).rows;
    } finally {
      await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
    }
  }

  it('ana crea su salida (de antes, sin DORA), la edita y le sube una foto', async () => {
    await db.query('insert into auth.users (id) values ($1) on conflict do nothing', [SIN_PERFIL]);
    const tienen = (await db.query<{ id: string }>('select id from perfiles')).rows.map((r) => r.id);
    if (!tienen.includes(PERSONAS.ana)) await crearPerfil('ana', 'Ana');
    if (!tienen.includes(PERSONAS.beto)) await crearPerfil('beto', 'Beto');
    [{ id: salidaDeAna }] = await como<{ id: string }>('ana', `insert into salidas (titulo, fecha) values ('Volcán de Pacaya', '2025-03-08') returning id`);
    await como('ana', `update salidas set titulo = 'Pacaya con mi hermana', lugar_texto = 'San Vicente Pacaya' where id = $1`, [salidaDeAna]);
    await como('ana', 'insert into salida_fotos (salida_id, ruta) values ($1, $2)', [salidaDeAna, fotoDe('ana', salidaDeAna, 1)]);
    await como('ana', `insert into storage.objects (bucket_id, name) values ('salidas', $1)`, [fotoDe('ana', salidaDeAna, 1)]);
    expect(await como('ana', 'select titulo, lugar_texto from salidas where id = $1', [salidaDeAna]))
      .toEqual([{ titulo: 'Pacaya con mi hermana', lugar_texto: 'San Vicente Pacaya' }]);
  });

  it('beto (18+) la ve con su foto, pero no la puede editar, borrar ni subirle fotos', async () => {
    expect(await como('beto', 'select titulo from salidas where id = $1', [salidaDeAna])).toHaveLength(1);
    expect(await como('beto', `select name from storage.objects where bucket_id = 'salidas'`)).toHaveLength(1);
    expect(await como('beto', `update salidas set titulo = 'mía' where id = $1 returning id`, [salidaDeAna])).toEqual([]);
    expect(await como('beto', 'delete from salidas where id = $1 returning id', [salidaDeAna])).toEqual([]);
    await expect(como('beto', 'insert into salida_fotos (salida_id, ruta) values ($1, $2)', [salidaDeAna, fotoDe('beto', salidaDeAna, 1)])).rejects.toThrow(/row-level security/);
    await expect(como('beto', `insert into storage.objects (bucket_id, name) values ('salidas', $1)`, [fotoDe('ana', salidaDeAna, 2)])).rejects.toThrow(/row-level security/);
    await expect(como('beto', 'insert into salida_fotos (salida_id, ruta) values ($1, $2)', [salidaDeAna, fotoDe('ana', salidaDeAna, 3)])).rejects.toThrow(/row-level security/);
  });

  it('una cuenta sin perfil 18+ (estudiante) no ve salidas de nadie; sin sesión, nada', async () => {
    expect(await comoSinPerfil('select id from salidas')).toEqual([]);
    expect(await comoSinPerfil(`select name from storage.objects where bucket_id = 'salidas'`)).toEqual([]);
    await expect(sinSesion('select id from salidas')).rejects.toThrow(/permission denied/);
    await expect(sinSesion('select id from salida_fotos')).rejects.toThrow(/permission denied/);
  });

  it('nadie marca "verificada" a mano: solo cuenta la llegada verificada al encuentro', async () => {
    await expect(como('ana', 'update salidas set verificada = true')).rejects.toThrow(/verificada/);
    await expect(como('ana', 'update salidas set perfil_id = $1', [PERSONAS.beto])).rejects.toThrow(/permission denied/);
    expect(await como('beto', 'select salida_verificada($1) as v', [salidaDeAna])).toEqual([{ v: false }]);
    const [{ id: ev }] = await como<{ id: string }>('ana', `insert into eventos (titulo, modalidad, inicia_en, cierra_en, minimo)
      values ('Caminata', 'virtual', $1, $2, 5) returning id`, [enHoras(96), enHoras(47)]);
    await como('ana', 'update salidas set evento_id = $2 where id = $1', [salidaDeAna, ev]);
    expect(await como('beto', 'select salida_verificada($1) as v', [salidaDeAna])).toEqual([{ v: false }]);
    await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true)', [ev, PERSONAS.ana]);
    expect(await como('beto', 'select salida_verificada($1) as v', [salidaDeAna])).toEqual([{ v: true }]);
    expect(await comoSinPerfil(`select salida_verificada('${salidaDeAna}') as v`)).toEqual([{ v: false }]);
  });

  it('ana borra su salida y se van sus fotos', async () => {
    await como('ana', 'delete from salidas where id = $1', [salidaDeAna]);
    expect(await db.query('select id from salida_fotos where salida_id = $1', [salidaDeAna])).toMatchObject({ rows: [] });
  });
});

describe('la comunidad es el feed; la persona, una tarjeta (5 dic)', () => {
  let club: string;
  let liceo: string;
  let foto: string;
  const SIN_PERFIL = '00000000-0000-0000-0000-0000000000f2';
  async function comoSinPerfil(sql: string, params: unknown[] = []) {
    await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${SIN_PERFIL}', false);`);
    try {
      return (await db.query(sql, params)).rows;
    } finally {
      await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
    }
  }
  async function sinSesionCon(sql: string, params: unknown[] = []) {
    await db.exec('set role anon;');
    try {
      return (await db.query(sql, params)).rows;
    } finally {
      await db.exec('reset role;');
    }
  }

  beforeAll(async () => {
    await db.query('insert into auth.users (id) values ($1) on conflict do nothing', [SIN_PERFIL]);
    const tienen = (await db.query<{ id: string }>('select id from perfiles')).rows.map((r) => r.id);
    for (const [p, n] of [['ana', 'Ana'], ['beto', 'Beto'], ['caro', 'Caro']] as const) if (!tienen.includes(PERSONAS[p])) await crearPerfil(p, n);
    [{ id: club }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo) values ('feed-ajedrez', 'Ajedrez de prueba', 'abierta') returning id`);
    [{ id: liceo }] = await como<{ id: string }>('ana', `insert into comunidades (slug, nombre, tipo, subtipo) values ('feed-liceo', 'Liceo feed', 'institucion', 'Colegio') returning id`);
  });

  it('un miembro publica en el perfil de su comunidad, con fotos y sin texto', async () => {
    const [{ id }] = await como<{ id: string }>('ana', `insert into publicaciones (comunidad_id, alcance, texto) values ($1, 'perfil', null) returning id`, [club]);
    foto = `${club}/${id}/foto-1.jpg`;
    await como('ana', `insert into storage.objects (bucket_id, name) values ('comunidades', $1)`, [foto]);
    await como('ana', 'insert into publicacion_fotos (publicacion_id, comunidad_id, ruta) values ($1, $2, $3)', [id, club, foto]);
    expect(await como('beto', 'select id from publicaciones where id = $1', [id])).toHaveLength(1);
    expect(await como('beto', `select name from storage.objects where bucket_id = 'comunidades'`)).toHaveLength(1);
  });

  it('en el muro sigue haciendo falta texto, y quien no es miembro no publica en el perfil', async () => {
    await expect(como('ana', `insert into publicaciones (comunidad_id, alcance, texto) values ($1, 'comunidad', null)`, [club])).rejects.toThrow(/texto_segun_alcance/);
    await expect(como('beto', `insert into publicaciones (comunidad_id, alcance, texto) values ($1, 'perfil', 'hola')`, [club])).rejects.toThrow(/row-level security/);
  });

  it('una institución no tiene perfil público: ahí hay menores', async () => {
    await expect(como('ana', `insert into publicaciones (comunidad_id, alcance, texto) values ($1, 'perfil', 'foto del grado')`, [liceo])).rejects.toThrow(/row-level security/);
  });

  it('nadie sube fotos a la publicación de otra persona', async () => {
    const [{ id }] = await como<{ id: string }>('ana', `select id from publicaciones where comunidad_id = $1 and alcance = 'perfil'`, [club]);
    await expect(como('beto', 'insert into publicacion_fotos (publicacion_id, comunidad_id, ruta) values ($1, $2, $3)', [id, club, `${club}/${id}/foto-9.jpg`])).rejects.toThrow(/row-level security/);
    await expect(como('beto', `insert into storage.objects (bucket_id, name) values ('comunidades', $1)`, [`${club}/${id}/foto-9.jpg`])).rejects.toThrow(/row-level security/);
  });

  it('me gusta: uno por persona, el total lo lleva la base y nadie ve quién', async () => {
    const [{ id }] = await como<{ id: string }>('ana', `select id from publicaciones where comunidad_id = $1 and alcance = 'perfil'`, [club]);
    await como('beto', 'insert into me_gusta (publicacion_id) values ($1)', [id]);
    await como('caro', 'insert into me_gusta (publicacion_id) values ($1)', [id]);
    await expect(como('beto', 'insert into me_gusta (publicacion_id) values ($1)', [id])).rejects.toThrow(/duplicate|me_gusta_pkey/);
    expect(await como('ana', 'select me_gusta from publicaciones where id = $1', [id])).toEqual([{ me_gusta: 2 }]);
    expect(await como('ana', 'select perfil_id from me_gusta')).toEqual([]);
    await expect(como('beto', 'update publicaciones set me_gusta = 100 where id = $1', [id])).rejects.toThrow(/permission denied/);
    await como('caro', 'delete from me_gusta where publicacion_id = $1', [id]);
    expect(await como('ana', 'select me_gusta from publicaciones where id = $1', [id])).toEqual([{ me_gusta: 1 }]);
    await expect(comoSinPerfil('insert into me_gusta (publicacion_id) values ($1)', [id])).rejects.toThrow(/row-level security/);
  });

  it('seguir: solo comunidades abiertas, cada quien lo suyo, y cuenta en los números', async () => {
    await como('beto', 'insert into seguidores (comunidad_id) values ($1)', [club]);
    await expect(como('beto', 'insert into seguidores (comunidad_id) values ($1)', [liceo])).rejects.toThrow(/row-level security/);
    await expect(como('beto', 'insert into seguidores (comunidad_id, perfil_id) values ($1, $2)', [club, PERSONAS.caro])).rejects.toThrow(/permission denied/);
    expect(await como('ana', 'select perfil_id from seguidores where comunidad_id = $1', [club])).toEqual([]);
    expect(await como('ana', 'select seguidores, miembros, encuentros, publicaciones from numeros_de_comunidad($1)', [club]))
      .toEqual([{ seguidores: 1, miembros: 1, encuentros: 0, publicaciones: 1 }]);
    await expect(sinSesion(`select * from numeros_de_comunidad('${club}')`)).rejects.toThrow(/permission denied/);
  });

  it('"Para vos" se ve sin cuenta, sin quién escribió y nunca de una institución', async () => {
    const filas = await sinSesionCon('select slug, texto, me_gusta, fotos, mio_me_gusta, la_sigo from para_vos(20, null)');
    expect(filas).toEqual([{ slug: 'feed-ajedrez', texto: null, me_gusta: 1, fotos: [foto], mio_me_gusta: false, la_sigo: false }]);
    expect(await como('beto', 'select mio_me_gusta, la_sigo from para_vos(20, null)')).toEqual([{ mio_me_gusta: true, la_sigo: true }]);
    expect(await sinSesionCon('select foto_en_para_vos($1) as si', [foto])).toEqual([{ si: true }]);
    expect(await comoSinPerfil('select id from para_vos(20, null)')).toEqual([]);
  });

  it('lo oculto sale de "Para vos" y sus fotos dejan de bajarse sin cuenta', async () => {
    const [{ id }] = await como<{ id: string }>('ana', `select id from publicaciones where comunidad_id = $1 and alcance = 'perfil'`, [club]);
    await db.query('update publicaciones set oculta = true where id = $1', [id]);
    expect(await sinSesionCon('select id from para_vos(20, null)')).toEqual([]);
    expect(await sinSesionCon('select foto_en_para_vos($1) as si', [foto])).toEqual([{ si: false }]);
    expect(await como('beto', 'select id from publicaciones where id = $1', [id])).toEqual([]);
    await db.query('update publicaciones set oculta = false where id = $1', [id]);
  });

  it('la persona: frase y hasta 6 fotos que solo ve gente 18+', async () => {
    await como('ana', `update perfiles set frase = 'Me late armar planes nuevos.' where id = $1`, [PERSONAS.ana]);
    await expect(como('ana', `update perfiles set frase = $2 where id = $1`, [PERSONAS.ana, 'x'.repeat(141)])).rejects.toThrow(/frase/);
    for (let i = 0; i < 6; i++) await como('ana', 'insert into perfil_fotos (ruta, orden) values ($1, $2)', [`${PERSONAS.ana}/cara-${i}.jpg`, i]);
    await expect(como('ana', 'insert into perfil_fotos (ruta, orden) values ($1, 0)', [`${PERSONAS.ana}/cara-7.jpg`])).rejects.toThrow(/hasta 6 fotos/);
    await expect(como('beto', 'insert into perfil_fotos (ruta) values ($1)', [`${PERSONAS.ana}/trampa.jpg`])).rejects.toThrow(/ruta_propia|row-level security/);
    await expect(como('beto', `insert into storage.objects (bucket_id, name) values ('perfiles', $1)`, [`${PERSONAS.ana}/trampa.jpg`])).rejects.toThrow(/row-level security/);
    expect(await como('beto', 'select ruta from perfil_fotos where perfil_id = $1', [PERSONAS.ana])).toHaveLength(6);
    expect(await comoSinPerfil('select ruta from perfil_fotos')).toEqual([]);
    await expect(sinSesion('select ruta from perfil_fotos')).rejects.toThrow(/permission denied/);
  });
});
