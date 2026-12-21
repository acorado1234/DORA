/**
 * PRUEBA · TE AVISAMOS, EL ENVÍO (s24-3): la huella del secreto, tomar los avisos que faltan por mandar,
 * anotar qué pasó y quitar teléfonos vencidos, en una base en memoria con todas las migraciones.
 * Sin el secreto bueno nadie ve ni cambia nada, y cada aviso se toma una sola vez.
 */
import { createHash } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const [ADMIN, ANA, BETO, SIN_TELEFONO, ESTUDIANTE] = [1, 2, 3, 4, 5].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const COLEGIO = '20000000-0000-0000-0000-000000000001';
const [VIENE, CANCELADO, EMPEZO, DEL_COLEGIO] = [1, 2, 3, 4].map((n) => `10000000-0000-0000-0000-00000000000${n}`);
const SECRETO = 'secreto-de-prueba';
const MALO = 'otro-secreto';
const huellaDe = (texto: string) => createHash('sha256').update(texto).digest('hex');
const telefonoDe = (id: string) => `https://push.ejemplo.test/telefono-${id.slice(-1)}`;

type Tomado = {
  aviso_id: string; perfil_id: string; tipo: string; evento_id: string; titulo: string;
  es_estudiante: boolean; es_de_su_institucion: boolean; enviados_hoy: number;
  suscripciones: { endpoint: string; p256dh: string; auth: string }[];
};

let db: PGlite;

/** Corre una consulta con la sesión de alguien (o sin sesión) y devuelve sus filas. */
async function como<T>(id: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role ${id ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${id ?? ''}', false);`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const guardarHuella = (id: string | null, huella: string) => como(id, 'select guardar_huella_de_envio($1)', [huella]);
const tomar = (secreto: string | null, limite = 50) => como<Tomado>(null, 'select * from tomar_avisos_para_telefono($1, $2)', [secreto, limite]);
const marcar = (secreto: string, aviso: string, estado: string) => como(null, 'select marcar_envio($1, $2, $3)', [secreto, aviso, estado]);
const quitarVencida = (secreto: string, endpoint: string) => como(null, 'select quitar_suscripcion_vencida($1, $2)', [secreto, endpoint]);

/** Deja un aviso en la campana de alguien y devuelve su id. */
async function avisar(perfil: string, tipo: string, evento = VIENE, hace = '0 hours'): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    'insert into avisos (perfil_id, tipo, evento_id, creado) values ($1, $2, $3, now() - $4::interval) returning id', [perfil, tipo, evento, hace]);
  return rows[0].id;
}
const estados = async () => (await db.query<{ estado: string }>('select estado from envios_aviso order by estado')).rows.map((f) => f.estado);
const cuantosTelefonos = async () => (await db.query<{ n: number }>('select count(*)::int as n from suscripciones_aviso')).rows[0].n;

async function guardarTelefono(id: string) {
  await como(id, `insert into suscripciones_aviso (endpoint, p256dh, auth) values ($1, 'llave', 'auth') on conflict do nothing`, [telefonoDe(id)]);
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  // Hoy la base no acepta perfiles sin 18+ confirmados; se afloja solo aquí para probar el caso del estudiante.
  await db.exec('alter table perfiles alter column confirmo_mayoria_en drop not null; set session_replication_role = replica;');
  for (const [i, id] of [ADMIN, ANA, BETO, SIN_TELEFONO, ESTUDIANTE].entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', $3)`,
      [id, `Persona ${i + 1}`, id === ESTUDIANTE ? null : new Date().toISOString()]);
  }
  await db.query('insert into admins (perfil_id) values ($1)', [ADMIN]);
  await db.query(`insert into comunidades (id, slug, nombre, tipo, verificada, creada_por) values ($1, 'colegio-de-prueba', 'Colegio de prueba', 'institucion', true, $2)`, [COLEGIO, ADMIN]);
  await db.query('update perfiles set institucion_id = $1 where id = $2', [COLEGIO, ESTUDIANTE]);
  for (const [id, cancelado, inicia, comunidad] of [
    [VIENE, false, '2 days', null], [CANCELADO, true, '2 days', null], [EMPEZO, false, '-1 hour', null], [DEL_COLEGIO, false, '2 days', COLEGIO],
  ] as const) {
    await db.query(`insert into eventos (id, titulo, organizador_id, modalidad, minimo, inicia_en, cierra_en, cancelado, comunidad_id)
      values ($1, 'Ajedrez', $2, 'virtual', 5, now() + $3::interval, now() + $3::interval - interval '1 hour', $4, $5)`, [id, ADMIN, inicia, cancelado, comunidad]);
    for (const perfil of [ANA, BETO, SIN_TELEFONO, ESTUDIANTE]) await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [id, perfil]);
  }
  await db.exec('set session_replication_role = origin');
}, 60_000);

beforeEach(async () => {
  await db.exec('delete from avisos; delete from llave_de_envio;');
  for (const id of [ADMIN, ANA, BETO, ESTUDIANTE]) await guardarTelefono(id);
  await guardarHuella(ADMIN, huellaDe(SECRETO));
});

afterAll(async () => {
  await db?.close();
});

describe('la huella del secreto', () => {
  it('solo la guarda un admin, y con el formato correcto', async () => {
    await expect(guardarHuella(ANA, huellaDe(MALO))).rejects.toThrow(/Solo un admin/);
    await expect(guardarHuella(null, huellaDe(MALO))).rejects.toThrow(/permission denied/);
    await expect(guardarHuella(ADMIN, 'corta')).rejects.toThrow(/formato/);
  });

  it('una nueva reemplaza a la anterior', async () => {
    await avisar(ANA, 'se_armo');
    await guardarHuella(ADMIN, huellaDe(MALO));
    expect(await tomar(SECRETO)).toEqual([]);
    expect(await tomar(MALO)).toHaveLength(1);
  });

  it('nadie lee ni toca las dos tablas, ni un admin, ni prueba secretos por separado', async () => {
    for (const quien of [null, ANA, ADMIN]) {
      for (const tabla of ['llave_de_envio', 'envios_aviso']) {
        await expect(como(quien, `select * from ${tabla}`)).rejects.toThrow(/permission denied/);
        await expect(como(quien, `delete from ${tabla}`)).rejects.toThrow(/permission denied/);
      }
      await expect(como(quien, 'select es_secreto_de_envio($1)', [SECRETO])).rejects.toThrow(/permission denied/);
    }
  });
});

describe('sin el secreto bueno', () => {
  it('con uno malo, vacío, nulo, la propia huella o sin huella guardada no sale ni cambia nada', async () => {
    const aviso = await avisar(ANA, 'se_armo');
    for (const malo of [MALO, '', null, huellaDe(SECRETO)]) expect(await tomar(malo)).toEqual([]);
    expect(await estados()).toEqual([]);

    await tomar(SECRETO);
    await marcar(MALO, aviso, 'enviado');
    const antes = await cuantosTelefonos();
    await quitarVencida(MALO, telefonoDe(ANA));
    await db.exec('delete from llave_de_envio');
    await marcar(SECRETO, aviso, 'enviado');
    await quitarVencida(SECRETO, telefonoDe(ANA));
    expect(await tomar(SECRETO)).toEqual([]);
    expect(await estados()).toEqual(['tomado']);
    expect(await cuantosTelefonos()).toBe(antes);
  });
});

describe('tomar los avisos por mandar', () => {
  it('salen solo sus tipos, solo de quien tiene teléfono guardado, y una sola vez', async () => {
    for (const tipo of ['se_armo', 'seguis_yendo', 'faltan_2', 'bienvenida', 'quedaron_pocos']) await avisar(ANA, tipo);
    await avisar(SIN_TELEFONO, 'se_armo');
    const tomados = await tomar(SECRETO);
    expect(tomados.map((t) => t.tipo).sort()).toEqual(['faltan_2', 'se_armo', 'seguis_yendo']);
    expect(new Set(tomados.map((t) => t.perfil_id))).toEqual(new Set([ANA]));
    expect(tomados[0].suscripciones).toEqual([{ endpoint: telefonoDe(ANA), p256dh: 'llave', auth: 'auth' }]);
    expect(await tomar(SECRETO)).toEqual([]);
  });

  it('no sale lo de hace más de 12 h, lo ya leído, lo cancelado ni lo que ya empezó', async () => {
    await avisar(ANA, 'se_armo', VIENE, '13 hours');
    await avisar(ANA, 'se_armo', CANCELADO);
    await avisar(ANA, 'se_armo', EMPEZO);
    const leido = await avisar(BETO, 'se_armo');
    await db.query('update avisos set leido_en = now() where id = $1', [leido]);
    expect(await tomar(SECRETO)).toEqual([]);
  });

  it('a quien ya no va no le llega; a quien organiza, sí', async () => {
    await db.query('delete from inscripciones where evento_id = $1 and perfil_id = $2', [VIENE, BETO]);
    await avisar(BETO, 'seguis_yendo');
    await avisar(ADMIN, 'se_armo');
    expect((await tomar(SECRETO)).map((t) => t.perfil_id)).toEqual([ADMIN]);
    await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [VIENE, BETO]);
  });

  it('respeta el límite y empieza por el más viejo', async () => {
    await avisar(ANA, 'se_armo');
    const viejo = await avisar(BETO, 'se_armo', VIENE, '2 hours');
    expect((await tomar(SECRETO, 1)).map((t) => t.aviso_id)).toEqual([viejo]);
    expect(await tomar(SECRETO, 0)).toEqual([]);
    expect(await tomar(SECRETO)).toHaveLength(1);
  });

  it('dice si es estudiante y si el encuentro es de su institución', async () => {
    await avisar(ESTUDIANTE, 'se_armo', DEL_COLEGIO);
    await avisar(ESTUDIANTE, 'se_armo', VIENE);
    await avisar(ANA, 'se_armo', DEL_COLEGIO);
    const tomados = await tomar(SECRETO);
    const de = (perfil: string, evento: string) => {
      const t = tomados.find((f) => f.perfil_id === perfil && f.evento_id === evento);
      return [t?.es_estudiante, t?.es_de_su_institucion];
    };
    expect(de(ESTUDIANTE, DEL_COLEGIO)).toEqual([true, true]);
    expect(de(ESTUDIANTE, VIENE)).toEqual([true, false]);
    expect(de(ANA, DEL_COLEGIO)).toEqual([false, false]);
  });

  it('un colegio sin verificar no cuenta como su institución', async () => {
    await db.exec('set session_replication_role = replica; update comunidades set verificada = false; set session_replication_role = origin;');
    await avisar(ESTUDIANTE, 'se_armo', DEL_COLEGIO);
    expect((await tomar(SECRETO))[0].es_de_su_institucion).toBe(false);
    await db.exec('set session_replication_role = replica; update comunidades set verificada = true; set session_replication_role = origin;');
  });

  it('ninguna columna trae nombres de personas', async () => {
    await avisar(ANA, 'se_armo');
    const [fila] = await tomar(SECRETO);
    expect(Object.keys(fila).sort()).toEqual(['aviso_id', 'enviados_hoy', 'es_de_su_institucion', 'es_estudiante',
      'evento_id', 'inicia_en', 'perfil_id', 'suscripciones', 'tipo', 'titulo']);
    expect(JSON.stringify(fila)).not.toContain('Persona');
  });
});

describe('"Se canceló" (s60-1)', () => {
  it('sale de lo cancelado, nunca de lo que sigue en pie', async () => {
    await avisar(ANA, 'cancelada', CANCELADO);
    await avisar(ANA, 'cancelada', VIENE);
    await avisar(ANA, 'se_armo', CANCELADO);
    expect((await tomar(SECRETO)).map((t) => [t.tipo, t.evento_id])).toEqual([['cancelada', CANCELADO]]);
  });

  it('con solo lo urgente sale si faltan 12 h o menos; lo demás queda para la mañana', async () => {
    const urgentes = () => como<Tomado>(null, 'select * from tomar_avisos_para_telefono($1, 50, true)', [SECRETO]);
    await avisar(ANA, 'cancelada', CANCELADO);
    await avisar(ANA, 'se_armo');
    expect(await urgentes()).toEqual([]);
    expect(await estados()).toEqual([]);
    await db.query(`update eventos set inicia_en = now() + interval '9 hours', cierra_en = now() where id = $1`, [CANCELADO]);
    expect((await urgentes()).map((t) => t.tipo)).toEqual(['cancelada']);
    await db.query(`update eventos set inicia_en = now() + interval '2 days', cierra_en = now() + interval '47 hours' where id = $1`, [CANCELADO]);
    expect((await tomar(SECRETO)).map((t) => t.tipo)).toEqual(['se_armo']);
  });

  it('una enviada no cuenta para el máximo del día', async () => {
    const aviso = await avisar(ANA, 'cancelada', CANCELADO);
    await tomar(SECRETO);
    await marcar(SECRETO, aviso, 'enviado');
    await avisar(ANA, 'se_armo');
    expect((await tomar(SECRETO))[0].enviados_hoy).toBe(0);
  });
});

describe('anotar qué pasó', () => {
  it('cuenta los enviados de hoy, no los de ayer ni los que no salieron', async () => {
    const [enviado, fallo, deAyer] = [await avisar(ANA, 'se_armo'), await avisar(ANA, 'faltan_2'), await avisar(ANA, 'se_armo', DEL_COLEGIO)];
    expect((await tomar(SECRETO)).every((t) => t.enviados_hoy === 0)).toBe(true);
    await marcar(SECRETO, enviado, 'enviado');
    await marcar(SECRETO, fallo, 'fallo');
    await marcar(SECRETO, deAyer, 'enviado');
    await db.query(`update envios_aviso set creado = now() - interval '1 day' where aviso_id = $1`, [deAyer]);
    await avisar(ANA, 'seguis_yendo');
    expect((await tomar(SECRETO))[0].enviados_hoy).toBe(1);
  });

  it('solo cambia lo tomado, una vez y a un estado de la lista', async () => {
    const aviso = await avisar(ANA, 'se_armo');
    await marcar(SECRETO, aviso, 'enviado');
    expect(await estados()).toEqual([]);
    await tomar(SECRETO);
    await marcar(SECRETO, aviso, 'inventado');
    expect(await estados()).toEqual(['tomado']);
    await marcar(SECRETO, aviso, 'no_sale');
    await marcar(SECRETO, aviso, 'enviado');
    expect(await estados()).toEqual(['no_sale']);
  });

  it('quita el teléfono vencido y ningún otro', async () => {
    const antes = await cuantosTelefonos();
    await quitarVencida(SECRETO, telefonoDe(ANA));
    expect(await cuantosTelefonos()).toBe(antes - 1);
    await avisar(ANA, 'se_armo');
    await avisar(BETO, 'se_armo');
    expect((await tomar(SECRETO)).map((t) => t.perfil_id)).toEqual([BETO]);
  });
});

describe('borrar la cuenta', () => {
  it('funciona con envíos anotados, y se van con ella', async () => {
    await avisar(BETO, 'se_armo');
    await tomar(SECRETO);
    await como(BETO, 'select borrar_mi_cuenta()');
    expect(await estados()).toEqual([]);
  });
});
