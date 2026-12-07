/**
 * PRUEBA · BORRAR MI CUENTA (s45-1): la función borrar_mi_cuenta() en una base
 * en memoria con todas las migraciones. Ana borra su cuenta: desaparece, sus
 * ganas que vienen se cancelan y lo pasado sigue contando sin su nombre.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-00000000000a';
const BETO = '00000000-0000-0000-0000-00000000000b';
const PASADO = '00000000-0000-0000-0000-0000000000e1';
const QUE_VIENE = '00000000-0000-0000-0000-0000000000e2';
const DE_BETO = '00000000-0000-0000-0000-0000000000e3';

let db: PGlite;

const enHoras = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

/** Llama la función con la sesión de alguien (o sin sesión). */
async function borrarCuentaComo(id: string | null) {
  await db.exec(`set role ${id ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${id ?? ''}', false);`);
  try {
    return (await db.query<{ r: Record<string, number> }>('select public.borrar_mi_cuenta() as r')).rows[0].r;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

async function contar(sql: string, params: unknown[] = []) {
  return Number((await db.query<{ n: number }>(sql, params)).rows[0].n);
}

/** Arma los datos de prueba sin pasar por los disparadores (como si ya hubieran pasado). */
async function prepararDatos() {
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre] of [[ANA, 'Ana'], [BETO, 'Beto']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, nombre]);
  }
  const evento = `insert into eventos (id, organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo) values ($1, $2, $3, 'virtual', $4, $4, 5)`;
  await db.query(evento, [PASADO, ANA, 'Tarde de lectura', enHoras(-48)]);
  await db.query(evento, [QUE_VIENE, ANA, 'Caminata del sábado', enHoras(48)]);
  await db.query(evento, [DE_BETO, BETO, 'Ajedrez en el parque', enHoras(72)]);
  for (const [evento_id, perfil_id] of [[PASADO, ANA], [PASADO, BETO], [QUE_VIENE, ANA], [QUE_VIENE, BETO], [DE_BETO, ANA], [DE_BETO, BETO]]) {
    await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [evento_id, perfil_id]);
  }
  await db.query('insert into llegadas (evento_id, perfil_id, verificada) values ($1, $2, true), ($1, $3, true)', [PASADO, ANA, BETO]);
  await db.exec(`set session_replication_role = origin;`);
}

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await prepararDatos();
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('borrar mi cuenta', () => {
  it('sin sesión no se puede', async () => {
    await expect(borrarCuentaComo(null)).rejects.toThrow();
  });

  it('no recibe un id: Beto no puede borrar a Ana', async () => {
    await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${BETO}', false);`);
    await expect(db.query('select public.borrar_mi_cuenta($1)', [ANA])).rejects.toThrow();
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
    expect(await contar('select count(*) as n from perfiles where id = $1', [ANA])).toBe(1);
  });

  it('Ana borra su cuenta: desaparece, cancela lo que viene y lo pasado sigue contando sin su nombre', async () => {
    const resumen = await borrarCuentaComo(ANA);
    expect(resumen).toEqual({ canceladas: 1, soltadas: 2, guardadas: 1 });

    expect(await contar('select count(*) as n from auth.users where id = $1', [ANA])).toBe(0);
    expect(await contar('select count(*) as n from perfiles where id = $1', [ANA])).toBe(0);

    const queViene = (await db.query<{ cancelado: boolean }>('select cancelado from eventos where id = $1', [QUE_VIENE])).rows;
    expect(queViene).toEqual([{ cancelado: true }]);
    expect(await contar('select count(*) as n from inscripciones where evento_id = $1', [DE_BETO])).toBe(1);

    expect(await contar('select count(*) as n from inscripciones where evento_id = $1', [PASADO])).toBe(2);
    expect(await contar('select count(*) as n from llegadas where evento_id = $1', [PASADO])).toBe(2);
    const nombres = (await db.query<{ nombre: string }>(
      'select p.nombre from llegadas l join perfiles p on p.id = l.perfil_id where l.evento_id = $1 order by p.nombre', [PASADO])).rows;
    expect(nombres.map((n) => n.nombre)).toEqual(['Alguien', 'Beto']);
  });

  it('a Beto no le pasa nada', async () => {
    expect(await contar('select count(*) as n from perfiles where id = $1', [BETO])).toBe(1);
    expect(await contar('select count(*) as n from inscripciones where perfil_id = $1', [BETO])).toBe(3);
  });
});
