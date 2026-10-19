/**
 * PRUEBAS DE MIGRACIÓN: que los datos que ya existen sobrevivan a cada cambio de la base.
 * Corre las migraciones una por una, con datos reales de ejemplo en medio.
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const migracion = (nombre: string) => readFileSync(join(__dirname, '..', 'migrations', nombre), 'utf8');

const SIMULACION_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`;

describe('20261019230000_varios_intereses', () => {
  it('un perfil con un solo interés lo conserva como lista', async () => {
    const db = new PGlite();
    await db.exec(SIMULACION_SUPABASE);
    await db.exec(migracion('20261019190000_inicial.sql'));
    const id = '00000000-0000-0000-0000-0000000000aa';
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into public.perfiles (id, nombre, rol, area, confirmo_mayoria_en) values ($1, 'Adrián', 'Profesional', 'tecnologia', now())`, [id]);

    await db.exec(migracion('20261019230000_varios_intereses.sql'));

    const { rows } = await db.query<{ intereses: string[] }>('select intereses from public.perfiles where id = $1', [id]);
    expect(rows).toEqual([{ intereses: ['tecnologia'] }]);
    // El código viejo sigue pudiendo leer `area` mientras se publica el nuevo.
    const viejo = await db.query<{ area: string }>('select area from public.perfiles where id = $1', [id]);
    expect(viejo.rows).toEqual([{ area: 'tecnologia' }]);
    await db.close();
  });
});
