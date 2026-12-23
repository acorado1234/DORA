/**
 * PRUEBAS DE LA REGLA DE 24 H ASEGURADA (s64-1): un presencial decide si se hace
 * al menos 24 h antes, haya corrido o no 20261020190000 en la base real.
 * Correr con: npm test
 */
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loQueBorra } from '../../scripts/sql-que-borra.mjs';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ESTA = '20261226030000_regla_24h_asegurada.sql';
const SQL_DE_ESTA = readFileSync(join(__dirname, '..', 'migrations', ESTA), 'utf8');

/**
 * La base como quedaría si 20261020190000 nunca se hubiera corrido a mano:
 * con la regla de 48 h de 20261020160000 y sin ultima_inscripcion().
 */
async function vueltaALaDe48h(db: PGlite) {
  await db.exec(`
    alter table public.eventos drop constraint eventos_presencial_decide_24h;
    alter table public.eventos add constraint eventos_presencial_cierra_48h
      check (modalidad <> 'presencial' or cierra_en <= inicia_en - interval '48 hours') not valid;
    drop function public.ultima_inscripcion(text, timestamptz);
  `);
}

/** Arma un presencial que decide `horasAntes` antes de empezar (sin disparadores: solo prueba la restricción). */
async function presencialQueDecide(db: PGlite, horasAntes: number) {
  await db.exec(`set session_replication_role = replica`);
  try {
    await db.query(
      `insert into public.eventos (organizador_id, titulo, modalidad, inicia_en, cierra_en, minimo, lugar_id)
       values (gen_random_uuid(), 'Ajedrez', 'presencial', now() + interval '96 hours', now() + interval '96 hours' - make_interval(hours => $1), 5, gen_random_uuid())`,
      [horasAntes],
    );
  } finally {
    await db.exec(`set session_replication_role = origin`);
  }
}

async function reglasDePlazo(db: PGlite) {
  const { rows } = await db.query<{ conname: string }>(
    `select conname from pg_constraint where conrelid = 'public.eventos'::regclass and conname like 'eventos_presencial_%h' order by conname`,
  );
  return rows.map((r) => r.conname);
}

describe('regla de 24 h asegurada', () => {
  it('sobre una base que ya tenía la de 24 h: queda solo la de 24 h', async () => {
    const db = await baseConTodasLasMigraciones();
    expect(await reglasDePlazo(db)).toEqual(['eventos_presencial_decide_24h']);
    await presencialQueDecide(db, 24);
    await expect(presencialQueDecide(db, 23)).rejects.toThrow(/eventos_presencial_decide_24h/);
    await db.close();
  }, 60_000);

  it('sobre una base que seguía con la de 48 h: pasa a 24 h y un presencial a 30 h ya se puede', async () => {
    const db = await baseConTodasLasMigraciones();
    await vueltaALaDe48h(db);
    await expect(presencialQueDecide(db, 30)).rejects.toThrow(/eventos_presencial_cierra_48h/);
    await db.exec(SQL_DE_ESTA);
    expect(await reglasDePlazo(db)).toEqual(['eventos_presencial_decide_24h']);
    await presencialQueDecide(db, 30);
    await presencialQueDecide(db, 24);
    await expect(presencialQueDecide(db, 23)).rejects.toThrow(/eventos_presencial_decide_24h/);
    const { rows } = await db.query<{ hora: string }>(
      `select public.ultima_inscripcion('presencial', '2027-01-09 10:00+00') = '2027-01-09 09:00+00' as hora`,
    );
    expect(rows).toEqual([{ hora: true }]);
    await db.close();
  }, 60_000);

  it('correrla otra vez no falla y no deja reglas repetidas', async () => {
    const db = await baseConTodasLasMigraciones();
    await db.exec(SQL_DE_ESTA);
    expect(await reglasDePlazo(db)).toEqual(['eventos_presencial_decide_24h']);
    await db.close();
  }, 60_000);

  it('la fusión automática no la frena: solo agrega', () => {
    expect(loQueBorra(SQL_DE_ESTA)).toEqual([]);
  });
});
