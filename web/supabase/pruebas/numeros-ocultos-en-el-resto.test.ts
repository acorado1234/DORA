/**
 * PRUEBA · AQUÍ NADIE VE TU NÚMERO, EN LO QUE FALTABA (s62-2): el punto de encuentro, lo que hace falta y el
 * enlace de un virtual también se cuidan en la base, con la misma lista de casos que la app.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MENSAJE_CONTACTO } from '../../src/dominio/contacto';
import { CASOS_DE_ENLACES_VIRTUALES, CASOS_DE_LO_QUE_HACE_FALTA, CASOS_DE_NUMEROS } from '../../src/dominio/contacto.casos';
import { PUNTO_ENCUENTRO_MAX, PUNTO_ENCUENTRO_MIN } from '../../src/dominio/eventos';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONA = '00000000-0000-0000-0000-000000000001';
const COMUNIDAD = '00000000-0000-0000-0000-0000000000c1';

let db: PGlite;
type Fila = Record<string, unknown>;

/** Corre algo con la sesión de quien organiza, como quien le habla directo a la base sin pasar por la app. */
async function conSesion(consulta: string, valores: unknown[] = []): Promise<Fila[]> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [PERSONA]);
  await db.exec('set role authenticated');
  try {
    return (await db.query<Fila>(consulta, valores)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`);
  }
}

/** Guarda algo como si fuera de antes de esta regla: sin disparadores. */
async function comoAntes(consulta: string, valores: unknown[] = []) {
  await db.exec('set session_replication_role = replica');
  await db.query(consulta, valores);
  await db.exec('set session_replication_role = origin');
}

/** Unas ganas nuevas de quien organiza (las otras reglas de fuego tienen sus propias pruebas). */
async function tirarGanas(): Promise<string> {
  const [fila] = await conSesion(
    `insert into eventos (comunidad_id, titulo, modalidad, minimo, inicia_en, cierra_en)
     values ($1, 'Ajedrez', 'virtual', 5, now() + interval '3 days', now() + interval '2 days') returning id`,
    [COMUNIDAD],
  );
  return fila.id as string;
}

const ponerPunto = (evento: string, texto: string) =>
  conSesion('insert into puntos_encuentro (evento_id, texto) values ($1, $2) returning texto', [evento, texto]);
const ponerLoQueHaceFalta = (evento: string, cosa: string) =>
  conSesion('insert into eventos_hace_falta (evento_id, cosa) values ($1, $2) returning cosa', [evento, cosa]);
const ponerEnlace = (evento: string, url: string) =>
  conSesion('insert into eventos_enlaces (evento_id, url) values ($1, $2) returning url', [evento, url]);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  const personas = [PERSONA, '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003'];
  for (const id of personas) {
    await comoAntes('insert into auth.users (id) values ($1)', [id]);
    await comoAntes(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Persona', 'Docente', '{arte}', now())`, [id]);
  }
  await comoAntes(
    `insert into comunidades (id, slug, nombre, tipo, area, descripcion, creada_por) values ($1, 'ajedrez', 'Ajedrez', 'abierta', 'arte', 'Jugamos', $2)`,
    [COMUNIDAD, PERSONA],
  );
  // Solo una comunidad que ya nació arma ganas (s62-1): nace con 3.
  for (const id of personas) await comoAntes('insert into miembros (comunidad_id, perfil_id) values ($1, $2)', [COMUNIDAD, id]);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('el punto de encuentro', () => {
  const largoValido = ([escrito]: [string, string]) => {
    const largo = escrito.trim().length;
    return largo >= PUNTO_ENCUENTRO_MIN && largo <= PUNTO_ENCUENTRO_MAX;
  };

  it.each(CASOS_DE_NUMEROS.filter(largoValido))('%j se guarda como %j', async (escrito, guardado) => {
    const [fila] = await ponerPunto(await tirarGanas(), escrito);
    expect(fila.texto).toBe(guardado);
  });

  it('un punto con 5555-1234 queda [número oculto], al poner y al cambiar', async () => {
    const evento = await tirarGanas();
    expect((await ponerPunto(evento, 'Entrada norte, llamame al 5555-1234'))[0].texto).toBe('Entrada norte, llamame al [número oculto]');
    const [fila] = await conSesion(`update puntos_encuentro set texto = 'Ahora al +502 4123 4567' where evento_id = $1 returning texto`, [evento]);
    expect(fila.texto).toBe('Ahora al [número oculto]');
  });

  it('un chat o un grupo frena', async () => {
    await expect(ponerPunto(await tirarGanas(), 'Avisame: wa.me/50255551234')).rejects.toThrow(MENSAJE_CONTACTO.telefono);
    await expect(ponerPunto(await tirarGanas(), 'Unite a t.me/fiestasgt')).rejects.toThrow(MENSAJE_CONTACTO.grupo);
  });

  it('lo de antes no se toca', async () => {
    const evento = await tirarGanas();
    await comoAntes('insert into puntos_encuentro (evento_id, texto) values ($1, $2)', [evento, 'Al 5555-1234']);
    const { rows } = await db.query<Fila>('select texto from puntos_encuentro where evento_id = $1', [evento]);
    expect(rows[0].texto).toBe('Al 5555-1234');
  });
});

describe('lo que hace falta', () => {
  it.each(CASOS_DE_LO_QUE_HACE_FALTA)('%j se guarda: %s (igual que en la app)', async (cosa, seGuarda) => {
    const intento = ponerLoQueHaceFalta(await tirarGanas(), cosa);
    if (seGuarda) expect((await intento)[0].cosa).toBe(cosa);
    else await expect(intento).rejects.toThrow();
  });

  it('un grupo frena con el mensaje amable, también al cambiarla', async () => {
    const evento = await tirarGanas();
    await expect(ponerLoQueHaceFalta(evento, 'discord.gg')).rejects.toThrow(MENSAJE_CONTACTO.grupo);
    await ponerLoQueHaceFalta(evento, 'balón');
    await expect(conSesion(`update eventos_hace_falta set cosa = 'telegram.dog' where evento_id = $1`, [evento])).rejects.toThrow(MENSAJE_CONTACTO.grupo);
  });
});

describe('el enlace de un virtual', () => {
  it.each(CASOS_DE_ENLACES_VIRTUALES)('%j manda a: %s (igual que en la app)', async (url, aDonde) => {
    const intento = ponerEnlace(await tirarGanas(), url);
    if (aDonde) await expect(intento).rejects.toThrow(MENSAJE_CONTACTO[aDonde]);
    else expect((await intento)[0].url).toBe(url);
  });

  it('al cambiarlo por un chat, frena', async () => {
    const evento = await tirarGanas();
    await ponerEnlace(evento, 'https://meet.google.com/abc-defg-hij');
    await expect(conSesion(`update eventos_enlaces set url = 'https://wa.me/50255551234' where evento_id = $1`, [evento])).rejects.toThrow(
      MENSAJE_CONTACTO.telefono,
    );
  });
});
