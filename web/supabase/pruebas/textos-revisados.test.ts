/**
 * PRUEBA · EL TEXTO QUE SÍ SE REVISÓ (s58-1): si quien organiza cambia el título o la descripción de un presencial
 * ya aprobado, el enlace deja de decir que una persona lo revisó, hasta que un admin acepte el texto o vuelva al revisado.
 * Y al aprobar por primera vez (s61-1), solo se aprueba el texto que el admin leyó, también lo que hace falta (s65-1).
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ADMIN, ORGANIZA, OTRA] = [1, 2, 3].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const REVISADO = { titulo: 'Ajedrez en el café', descripcion: 'Partidas de 10 minutos.' };

let db: PGlite;
let ganas: string;

type Fila = Record<string, unknown>;

/** Corre algo con la sesión de esa persona, como desde la app; sin persona, como alguien sin cuenta. */
async function como(persona: string | null, consulta: string, valores: unknown[] = []): Promise<Fila[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [persona ?? '']);
  await db.exec(`set role ${persona ? 'authenticated' : 'anon'}`);
  try {
    return (await db.query<Fila>(consulta, valores)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`);
  }
}

/** Unas ganas ya en el estado pedido, sin pasar por la revisión. */
async function tirarGanas(extra: Fila = {}): Promise<string> {
  const fila: Fila = { ...REVISADO, organizador_id: ORGANIZA, modalidad: 'presencial', lugar_id: CAFE, minimo: 5, duracion_min: 60, revision: 'aprobada', ...extra };
  const columnas = Object.keys(fila);
  await db.exec('set session_replication_role = replica');
  const { rows: [{ id }] } = await db.query<{ id: string }>(
    `insert into eventos (${columnas.join(', ')}, inicia_en, cierra_en)
     values (${columnas.map((_, i) => `$${i + 1}`).join(', ')}, now() + interval '3 days', now() + interval '2 days') returning id`,
    Object.values(fila),
  );
  await db.exec('set session_replication_role = origin');
  return id;
}

const editar = (id: string, cambios: Partial<typeof REVISADO>) => {
  const { titulo, descripcion } = { ...REVISADO, ...cambios };
  return como(ORGANIZA, 'update eventos set titulo = $2, descripcion = $3 where id = $1 returning id', [id, titulo, descripcion]);
};
const diceRevisado = async (id: string) => (await como(null, 'select revisado_este from confianza_publica_ganas($1)', [id]))[0].revisado_este;
const guardados = () => como(ADMIN, 'select evento_id, titulo, descripcion from textos_revisados');
const textoDe = async (id: string) => (await db.query('select titulo, descripcion from eventos where id = $1', [id])).rows[0];
/** cambiado_en como texto: es lo que le llega a la pantalla, con todos sus decimales. */
const cambiadoEn = async () => (await como(ADMIN, 'select cambiado_en::text from textos_revisados'))[0].cambiado_en;
const aceptar = (persona: string | null, id: string, visto: unknown) => como(persona, 'select aceptar_texto($1, $2::text::timestamptz)', [id, visto]);
const aprobarLeido = (persona: string | null, id: string, leido: { titulo: string; descripcion: string | null } = REVISADO) =>
  como(persona, 'select aprobar_evento_leido($1, $2, $3)', [id, leido.titulo, leido.descripcion]);
const aprobarConLoQueHaceFalta = (id: string, haceFalta: string | null) =>
  como(ADMIN, 'select aprobar_evento_leido($1, $2, $3, $4)', [id, REVISADO.titulo, REVISADO.descripcion, haceFalta]);
const pedir = (id: string, cosa: string) => como(ORGANIZA, 'insert into eventos_hace_falta (evento_id, cosa) values ($1, $2) returning evento_id', [id, cosa]);
const revisionDe = async (id: string) => (await db.query<Fila>('select revision from eventos where id = $1', [id])).rows[0].revision;
const volver = (persona: string | null, id: string) => como(persona, 'select volver_al_texto_revisado($1)', [id]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec('set session_replication_role = replica');
  for (const id of [ADMIN, ORGANIZA, OTRA]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(
      `insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Persona', 'Docente', '{matematica}', now())`,
      [id],
    );
  }
  await db.query('insert into admins (perfil_id) values ($1)', [ADMIN]);
  await db.query(`insert into lugares (id, nombre, tipo, direccion, zona, estado, activo) values ($1, 'Café de prueba', 'cafe', '4a avenida', 'Zona 4', 'aprobado', true)`, [CAFE]);
  await db.exec('set session_replication_role = origin');
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from eventos');
  ganas = await tirarGanas();
});

afterAll(async () => {
  await db?.close();
});

describe('el enlace solo dice "revisado" del texto que se revisó', () => {
  it('aprobado y sin cambios: sí', async () => {
    expect(await diceRevisado(ganas)).toBe(true);
  });

  it('al cambiar solo el título, solo la descripción o quitarla: ya no', async () => {
    for (const cambio of [{ titulo: 'Otra cosa' }, { descripcion: 'Otra descripción' }, { descripcion: null as unknown as string }]) {
      const id = await tirarGanas();
      expect(await editar(id, cambio)).toHaveLength(1);
      expect(await diceRevisado(id), JSON.stringify(cambio)).toBe(false);
    }
  });

  it('guardar el mismo texto no cambia nada', async () => {
    await editar(ganas, {});
    expect(await diceRevisado(ganas)).toBe(true);
    expect(await guardados()).toEqual([]);
  });

  it('volver a escribir el original lo deja como estaba', async () => {
    await editar(ganas, { titulo: 'Otra cosa' });
    await editar(ganas, {});
    expect(await diceRevisado(ganas)).toBe(true);
    expect(await guardados()).toEqual([]);
  });

  it('con dos cambios seguidos se guarda el texto revisado, no el del medio', async () => {
    await editar(ganas, { titulo: 'El del medio' });
    await editar(ganas, { titulo: 'El último', descripcion: 'Otra' });
    expect(await guardados()).toEqual([{ evento_id: ganas, ...REVISADO }]);
  });

  it('lo que nadie revisó (no requiere, pendiente o virtual) no guarda nada', async () => {
    for (const extra of [{ revision: 'no_requiere' }, { revision: 'pendiente' }, { modalidad: 'virtual', lugar_id: null }]) {
      await editar(await tirarGanas(extra), { titulo: 'Otra cosa' });
    }
    expect(await guardados()).toEqual([]);
  });

  it('nadie pierde su lugar: ni quienes se sumaron, ni el mínimo, ni la fecha, ni el estado', async () => {
    const foto = async () => (await db.query(
      `select e.minimo, e.maximo, e.inicia_en, e.cierra_en, e.lugar_id, e.revision, e.cancelado,
              (select array_agg(i.perfil_id) from inscripciones i where i.evento_id = e.id) as sumados
       from eventos e where e.id = $1`, [ganas])).rows[0];
    await db.exec('set session_replication_role = replica');
    await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [ganas, OTRA]);
    await db.exec('set session_replication_role = origin');
    const antes = await foto();
    expect(antes).toMatchObject({ sumados: [OTRA] });
    await editar(ganas, { titulo: 'Otra cosa' });
    expect(await foto()).toEqual(antes);
    await volver(ADMIN, ganas);
    expect(await foto()).toEqual(antes);
  });
});

describe('un admin decide qué pasa con el texto nuevo', () => {
  beforeEach(() => editar(ganas, { titulo: 'Otra cosa' }));

  it('aceptarlo: el texto nuevo queda como revisado', async () => {
    await aceptar(ADMIN, ganas, await cambiadoEn());
    expect(await diceRevisado(ganas)).toBe(true);
    expect(await textoDe(ganas)).toEqual({ ...REVISADO, titulo: 'Otra cosa' });
  });

  it('si el texto cambió otra vez mientras lo leía, no se acepta', async () => {
    const visto = await cambiadoEn();
    await editar(ganas, { titulo: 'Algo que el admin no leyó' });
    await expect(aceptar(ADMIN, ganas, visto)).rejects.toThrow(/cambió otra vez/);
    expect(await diceRevisado(ganas)).toBe(false);
  });

  it('volver al revisado: regresa el original y se dice revisado', async () => {
    await volver(ADMIN, ganas);
    expect(await textoDe(ganas)).toEqual(REVISADO);
    expect(await diceRevisado(ganas)).toBe(true);
    expect(await guardados()).toEqual([]);
  });

  it('sin nada que decidir, las dos dan un error corto', async () => {
    const visto = await cambiadoEn();
    await volver(ADMIN, ganas);
    await expect(aceptar(ADMIN, ganas, visto)).rejects.toThrow(/ya no está esperando/);
    await expect(volver(ADMIN, ganas)).rejects.toThrow(/ya no está esperando/);
  });

  it('nadie más puede: ni quien organiza, ni otra persona, ni alguien sin cuenta', async () => {
    const visto = await cambiadoEn();
    for (const persona of [ORGANIZA, OTRA]) {
      await expect(aceptar(persona, ganas, visto)).rejects.toThrow(/Solo un admin/);
      await expect(volver(persona, ganas)).rejects.toThrow(/Solo un admin/);
    }
    await expect(aceptar(null, ganas, visto)).rejects.toThrow(/permission denied/);
    await expect(volver(null, ganas)).rejects.toThrow(/permission denied/);
    expect(await diceRevisado(ganas)).toBe(false);
  });

  it('solo un admin lee el texto guardado, y nadie lo escribe ni lo borra directo', async () => {
    for (const persona of [ORGANIZA, OTRA]) expect(await como(persona, 'select evento_id from textos_revisados')).toEqual([]);
    await expect(como(null, 'select evento_id from textos_revisados')).rejects.toThrow(/permission denied/);
    for (const persona of [ORGANIZA, ADMIN]) {
      await expect(como(persona, 'delete from textos_revisados')).rejects.toThrow(/permission denied/);
      await expect(como(persona, `update textos_revisados set titulo = 'x'`)).rejects.toThrow(/permission denied/);
      await expect(como(persona, `insert into textos_revisados (evento_id, titulo) values ($1, 'x')`, [ganas])).rejects.toThrow(/permission denied/);
    }
  });
});

describe('al aprobar por primera vez, solo vale el texto que leyó el admin', () => {
  let espera: string;
  beforeEach(async () => { espera = await tirarGanas({ revision: 'pendiente' }); });

  it('con el mismo texto se aprueba, y quien organiza queda apuntado', async () => {
    await aprobarLeido(ADMIN, espera);
    expect(await revisionDe(espera)).toBe('aprobada');
    expect(await diceRevisado(espera)).toBe(true);
    expect((await db.query('select perfil_id from inscripciones where evento_id = $1', [espera])).rows).toEqual([{ perfil_id: ORGANIZA }]);
  });

  it('aprueba también el lugar nuevo que traen', async () => {
    const [{ id: lugar }] = (await db.query<{ id: string }>(
      `insert into lugares (nombre, tipo, direccion, zona, estado, activo) values ('Lugar nuevo de prueba', 'cafe', '5a avenida', 'Zona 4', 'en_revision', true) returning id`)).rows;
    await aprobarLeido(ADMIN, await tirarGanas({ revision: 'pendiente', lugar_id: lugar }));
    expect((await db.query('select estado from lugares where id = $1', [lugar])).rows).toEqual([{ estado: 'aprobado' }]);
  });

  it('si cambió el título, la descripción o la quitaron, no se aprueba y sigue esperando', async () => {
    for (const cambio of [{ titulo: 'Otra cosa' }, { descripcion: 'Otra descripción' }, { descripcion: null as unknown as string }]) {
      const id = await tirarGanas({ revision: 'pendiente' });
      expect(await editar(id, cambio)).toHaveLength(1);
      await expect(aprobarLeido(ADMIN, id), JSON.stringify(cambio)).rejects.toThrow(/Cambió el texto/);
      expect(await revisionDe(id)).toBe('pendiente');
      await aprobarLeido(ADMIN, id, { ...REVISADO, ...cambio });
      expect(await revisionDe(id)).toBe('aprobada');
    }
  });

  it('sin descripción funciona, esté vacía o no esté', async () => {
    for (const [guardada, leida] of [[null, null], ['', null], [null, ''], ['', '']]) {
      const id = await tirarGanas({ revision: 'pendiente', descripcion: guardada });
      await aprobarLeido(ADMIN, id, { titulo: REVISADO.titulo, descripcion: leida });
      expect(await revisionDe(id)).toBe('aprobada');
    }
  });

  it('una descripción de varios renglones es la misma si nadie la tocó', async () => {
    const texto = { titulo: REVISADO.titulo, descripcion: 'Uno\nDos\r\n\r\nTres' };
    const id = await tirarGanas({ revision: 'pendiente', ...texto });
    await aprobarLeido(ADMIN, id, texto);
    expect(await revisionDe(id)).toBe('aprobada');
  });

  it('lo que ya se decidió o no existe da un error corto', async () => {
    await aprobarLeido(ADMIN, espera);
    for (const id of [espera, OTRA]) await expect(aprobarLeido(ADMIN, id)).rejects.toThrow(/no está esperando revisión/);
  });

  it('lo que hace falta también es lo leído: si cambió o apareció, no se aprueba', async () => {
    expect(await pedir(espera, 'hielera, parlante')).toHaveLength(1);
    await aprobarConLoQueHaceFalta(espera, 'hielera, parlante');
    expect(await revisionDe(espera)).toBe('aprobada');

    const cambiada = await tirarGanas({ revision: 'pendiente' });
    await pedir(cambiada, 'hielera');
    expect(await como(ORGANIZA, `update eventos_hace_falta set cosa = 'hielera, parlante' where evento_id = $1 returning evento_id`, [cambiada])).toHaveLength(1);
    await expect(aprobarConLoQueHaceFalta(cambiada, 'hielera')).rejects.toThrow(/Cambió el texto o lo que hace falta/);
    expect(await revisionDe(cambiada)).toBe('pendiente');

    const aparecio = await tirarGanas({ revision: 'pendiente' });
    await pedir(aparecio, 'parlante');
    for (const leido of [null, '']) await expect(aprobarConLoQueHaceFalta(aparecio, leido)).rejects.toThrow(/Cambió el texto o lo que hace falta/);
    await expect(aprobarLeido(ADMIN, aparecio), 'la de 3 datos (código de antes) tampoco').rejects.toThrow(/Cambió el texto o lo que hace falta/);
    expect(await revisionDe(aparecio)).toBe('pendiente');
  });

  it('sin nada que haga falta, vacío y null son lo mismo; y la de 3 datos sigue aprobando', async () => {
    await aprobarConLoQueHaceFalta(espera, '');
    expect(await revisionDe(espera)).toBe('aprobada');
    const otra = await tirarGanas({ revision: 'pendiente' });
    await aprobarLeido(ADMIN, otra);
    expect(await revisionDe(otra)).toBe('aprobada');
  });

  it('aprobar_evento ya no se llama desde la app, ni siquiera un admin', async () => {
    for (const persona of [ADMIN, ORGANIZA]) await expect(como(persona, 'select aprobar_evento($1)', [espera])).rejects.toThrow(/permission denied/);
    expect(await revisionDe(espera)).toBe('pendiente');
  });

  it('nadie más puede: ni quien organiza, ni otra persona, ni alguien sin cuenta', async () => {
    for (const persona of [ORGANIZA, OTRA]) await expect(aprobarLeido(persona, espera)).rejects.toThrow(/Solo un admin/);
    await expect(aprobarLeido(null, espera)).rejects.toThrow(/permission denied/);
    expect(await revisionDe(espera)).toBe('pendiente');
  });
});
