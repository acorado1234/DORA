/**
 * PRUEBA · AQUÍ NADIE VE TU NÚMERO, TAMBIÉN DESDE LA BASE (s59-1): quien le hable directo a la base con su
 * sesión no puede publicar un teléfono ni un grupo de chat. La app y la base siguen la misma lista de casos.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buscarChatEnEnlace, MENSAJE_CONTACTO, ocultarNumeros } from '../../src/dominio/contacto';
import { CASOS_DE_CHATS, CASOS_DE_NUMEROS } from '../../src/dominio/contacto.casos';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONA = '00000000-0000-0000-0000-000000000001';
const COMUNIDAD = '00000000-0000-0000-0000-0000000000c1';

let db: PGlite;
type Fila = Record<string, unknown>;

/** Corre algo con la sesión de la persona, como quien le habla directo a la base sin pasar por la app. */
async function conSesion(consulta: string, valores: unknown[] = []): Promise<Fila[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [PERSONA]);
  await db.exec('set role authenticated');
  try {
    return (await db.query<Fila>(consulta, valores)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`);
  }
}

const publicar = (texto: string, enlace: string | null = null) =>
  conSesion('insert into publicaciones (comunidad_id, texto, enlace) values ($1, $2, $3) returning id, texto, enlace', [COMUNIDAD, texto, enlace]);
const crearComunidad = (slug: string, nombre: string, descripcion: string) =>
  conSesion(`insert into comunidades (slug, nombre, tipo, area, descripcion) values ($1, $2, 'abierta', 'arte', $3)`, [slug, nombre, descripcion]);
const comunidad = async (slug: string) => (await db.query<Fila>('select nombre, descripcion from comunidades where slug = $1', [slug])).rows[0];

/** Unas ganas virtuales, sin las otras reglas de fuego (tienen sus propias pruebas). */
const tirarGanas = (titulo: string, descripcion: string | null = null, proposito: string | null = null) =>
  conSesion(
    `insert into eventos (comunidad_id, titulo, descripcion, proposito, modalidad, minimo, inicia_en, cierra_en)
     values ($1, $2, $3, $4, 'virtual', 5, now() + interval '3 days', now() + interval '2 days') returning id, titulo, descripcion, proposito`,
    [COMUNIDAD, titulo, descripcion, proposito],
  );

/** Guarda algo como si fuera de antes de esta regla: sin disparadores. */
async function comoAntes(consulta: string, valores: unknown[]) {
  await db.exec('set session_replication_role = replica');
  await db.query(consulta, valores);
  await db.exec('set session_replication_role = origin');
}

/** Textos armados con pedazos difíciles, siempre los mismos: pescan diferencias que nadie pensó en la lista. */
function textosRevueltos(cuantos: number): string[] {
  const pedazos = ['5555', '1234', '2026', '1999', '502', '+', '+1', '-', '.', ' ', '\u00a0', '\n', '7', '41234567', 'á', 'a', '_', '/', 'www.', 'https://', 'x.com/', 'T.me', 'wa.me', 'discord.gg', 'ñ', '(', ')', '٣'];
  let semilla = 20261220;
  const azar = (tope: number) => {
    semilla = (semilla * 48271) % 2147483647;
    return semilla % tope;
  };
  return Array.from({ length: cuantos }, () => Array.from({ length: 1 + azar(9) }, () => pedazos[azar(pedazos.length)]).join(''));
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await comoAntes('insert into auth.users (id) values ($1)', [PERSONA]);
  await comoAntes(
    `insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Persona', 'Docente', '{matematica}', now())`,
    [PERSONA],
  );
  await comoAntes(
    `insert into comunidades (id, slug, nombre, tipo, area, descripcion, creada_por) values ($1, 'de-antes', 'De antes', 'abierta', 'arte', 'Info al 5555-1234', $2)`,
    [COMUNIDAD, PERSONA],
  );
  await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [COMUNIDAD, PERSONA]);
  // Solo una comunidad que ya nació arma ganas (s62-1): nace con dos más.
  for (const otra of ['00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003']) {
    await comoAntes('insert into auth.users (id) values ($1)', [otra]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Otra', 'Docente', '{arte}', now())`, [otra]);
    await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [COMUNIDAD, otra]);
  }
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('la base y la app siguen la misma regla', () => {
  it.each(CASOS_DE_NUMEROS)('%j se guarda como %j', async (escrito, guardado) => {
    const { rows } = await db.query<Fila>('select ocultar_numeros($1) as texto', [escrito]);
    expect(rows[0].texto).toBe(guardado);
  });

  it.each(CASOS_DE_CHATS)('%j manda a: %s', async (escrito, aDonde) => {
    const { rows } = await db.query<Fila>('select chat_en_texto($1) as chat', [escrito]);
    expect(rows[0].chat).toBe(aDonde);
  });

  it('en miles de textos revueltos, las dos dicen lo mismo', async () => {
    const textos = textosRevueltos(5000);
    const { rows } = await db.query<Fila>(
      'select ocultar_numeros(t) as texto, chat_en_texto(t) as chat from unnest($1::text[]) with ordinality as u(t, n) order by n',
      [textos],
    );
    expect(textos.filter((t) => ocultarNumeros(t) !== t).length).toBeGreaterThan(200);
    const distintos = textos
      .map((t, i) => ({ t, app: [ocultarNumeros(t), buscarChatEnEnlace(t)], base: [rows[i].texto, rows[i].chat] }))
      .filter(({ app, base }) => app[0] !== base[0] || app[1] !== base[1]);
    expect(distintos).toEqual([]);
  });
});

describe('en el muro', () => {
  it('el teléfono sale oculto; el enlace a contenido queda igual', async () => {
    const [fila] = await publicar('Info al +502 5555 1234, temporada 2026-2027', 'https://youtube.com/watch?v=55551234');
    expect(fila).toMatchObject({ texto: 'Info al [número oculto], temporada 2026-2027', enlace: 'https://youtube.com/watch?v=55551234' });
  });

  it('un chat o un grupo no entra, ni en el texto ni en el enlace', async () => {
    await expect(publicar('Unite: t.me/fiestasgt')).rejects.toThrow(MENSAJE_CONTACTO.grupo);
    await expect(publicar('Mi grupo', 'https://chat.whatsapp.com/AbC123')).rejects.toThrow(MENSAJE_CONTACTO.grupo);
    await expect(publicar('Escribime', 'https://wa.me/50255551234')).rejects.toThrow(MENSAJE_CONTACTO.telefono);
  });
});

describe('en una comunidad', () => {
  it('nombre y descripción salen sin teléfonos, al crear y al editar', async () => {
    await crearComunidad('avon', 'Avon 5555-1234', 'Pedidos al 4123-4567');
    expect(await comunidad('avon')).toEqual({ nombre: 'Avon [número oculto]', descripcion: 'Pedidos al [número oculto]' });
    await conSesion(`update comunidades set descripcion = 'Ahora al 2233 4455' where slug = 'avon'`);
    expect((await comunidad('avon')).descripcion).toBe('Ahora al [número oculto]');
  });

  it('un grupo de chat frena', async () => {
    await expect(crearComunidad('grupo', 'Mi grupo', 'discord.gg/abc')).rejects.toThrow(MENSAJE_CONTACTO.grupo);
  });

  it('lo de antes no se toca al cambiar otra cosa', async () => {
    await conSesion(`update comunidades set color = '#C7A6F2' where slug = 'de-antes'`);
    expect((await comunidad('de-antes')).descripcion).toBe('Info al 5555-1234');
  });
});

describe('en unas ganas', () => {
  it('título, descripción y propósito salen sin teléfonos', async () => {
    const [fila] = await tirarGanas('Ajedrez 5555-1234', 'Dudas al 4123 4567', 'Llamen al +1 415 555 0134');
    expect(fila).toMatchObject({ titulo: 'Ajedrez [número oculto]', descripcion: 'Dudas al [número oculto]', proposito: 'Llamen al [número oculto]' });
  });

  it('el detalle del lugar también', async () => {
    const [fila] = await conSesion(
      `insert into eventos (comunidad_id, titulo, lugar, modalidad, minimo, inicia_en, cierra_en)
       values ($1, 'Ajedrez', 'Salón 3, 5555-1234', 'virtual', 5, now() + interval '3 days', now() + interval '2 days') returning lugar`,
      [COMUNIDAD],
    );
    expect(fila.lugar).toBe('Salón 3, [número oculto]');
  });

  it('al editar también; un chat frena', async () => {
    const [{ id }] = await tirarGanas('Ajedrez');
    const [fila] = await conSesion(`update eventos set descripcion = 'Al 5555-1234' where id = $1 returning descripcion`, [id]);
    expect(fila.descripcion).toBe('Al [número oculto]');
    await expect(conSesion(`update eventos set descripcion = 'wa.me/50255551234' where id = $1`, [id])).rejects.toThrow(MENSAJE_CONTACTO.telefono);
  });

  it('cancelar no cambia el texto de antes', async () => {
    const [{ id }] = await tirarGanas('Ajedrez');
    await comoAntes(`update eventos set descripcion = 'Al 5555-1234' where id = $1`, [id]);
    await conSesion(`select cancelar_ganas($1, 'otro')`, [id]);
    const { rows } = await db.query<Fila>('select descripcion, cancelado from eventos where id = $1', [id]);
    expect(rows[0]).toEqual({ descripcion: 'Al 5555-1234', cancelado: true });
  });
});
