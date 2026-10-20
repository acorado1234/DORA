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

describe('20261020020000_quitar_area', () => {
  async function baseHastaIntereses() {
    const db = new PGlite();
    await db.exec(SIMULACION_SUPABASE);
    await db.exec(migracion('20261019190000_inicial.sql'));
    await db.exec(migracion('20261019230000_varios_intereses.sql'));
    return db;
  }
  const id = '00000000-0000-0000-0000-0000000000bb';

  it('borra solo perfiles.area, sin perder intereses ni tocar las demás columnas area', async () => {
    const db = await baseHastaIntereses();
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into public.perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Ana', 'Docente', '{arte,baile}', now())`, [id]);

    await db.exec(migracion('20261020020000_quitar_area.sql'));

    const columnas = await db.query<{ table_name: string }>(
      `select table_name from information_schema.columns where table_schema = 'public' and column_name = 'area' order by table_name`,
    );
    expect(columnas.rows.map((c) => c.table_name)).toEqual(['comunidades', 'comunidades_resumen', 'eventos', 'eventos_resumen', 'pedidos']);
    const { rows } = await db.query<{ intereses: string[] }>('select intereses from public.perfiles where id = $1', [id]);
    expect(rows).toEqual([{ intereses: ['arte', 'baile'] }]);
    await db.close();
  });

  it('el seguro la detiene si un perfil perdería su interés', async () => {
    const db = await baseHastaIntereses();
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into public.perfiles (id, nombre, rol, area, intereses, confirmo_mayoria_en) values ($1, 'Beto', 'Docente', 'musica', '{arte}', now())`, [id]);

    await expect(db.exec(migracion('20261020020000_quitar_area.sql'))).rejects.toThrow(/Se detuvo sin borrar nada/);
    const sigue = await db.query<{ area: string }>('select area from public.perfiles where id = $1', [id]);
    expect(sigue.rows).toEqual([{ area: 'musica' }]);
    await db.close();
  });
});

describe('20261020160000_reglas_de_fuego_eventos', () => {
  it('los eventos viejos que no cumplen las reglas no frenan la migración ni se pierden', async () => {
    const db = new PGlite();
    await db.exec(SIMULACION_SUPABASE);
    for (const m of ['20261019190000_inicial.sql', '20261019230000_varios_intereses.sql', '20261020020000_quitar_area.sql', '20261020030000_creador_es_miembro.sql']) {
      await db.exec(migracion(m));
    }
    const id = '00000000-0000-0000-0000-0000000000cc';
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into public.perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, 'Caro', 'Docente', '{arte}', now())`, [id]);
    await db.query(
      `insert into public.eventos (organizador_id, titulo, modalidad, lugar, inicia_en, cierra_en, minimo) values ($1, 'Viejo', 'presencial', 'Texto libre', now() + interval '2 days', now() + interval '1 day', 1)`,
      [id],
    );

    await db.exec(migracion('20261020160000_reglas_de_fuego_eventos.sql'));

    const { rows } = await db.query<{ titulo: string; lugar: string; revision: string }>('select titulo, lugar, revision from public.eventos');
    expect(rows).toEqual([{ titulo: 'Viejo', lugar: 'Texto libre', revision: 'no_requiere' }]);
    const resumen = await db.query<{ inscritos: number }>('select inscritos from public.eventos_resumen');
    expect(resumen.rows).toEqual([{ inscritos: 0 }]);
    await db.close();
  });
});
