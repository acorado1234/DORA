/**
 * PRUEBAS DEL FRENO DE LA FUSIÓN AUTOMÁTICA: el SQL que puede borrar o cambiar
 * datos reales espera a Adrián; lo que solo agrega pasa. Correr con: npm test
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loQueBorra } from '../../scripts/sql-que-borra.mjs';

const MIGRACIONES = join(__dirname, '..', 'migrations');

describe('lo que frena', () => {
  it.each([
    ['alter table public.perfiles drop column area;', /columna/],
    ['drop table public.pedidos;', /tabla/],
    ['drop schema dora_ci;', /tabla/],
    ['drop function public.x() cascade;', /CASCADE/],
    ['truncate public.avisos;', /TRUNCATE/],
    ['delete from public.eventos where cancelado;', /DELETE/],
    ['DELETE FROM public.eventos;', /DELETE/],
    ['update public.perfiles set nombre = null;', /UPDATE/],
    ['update public.eventos as e set titulo = 1;', /UPDATE/],
    ['alter table public.eventos alter column minimo type smallint;', /tipo/],
    ['alter table public.eventos alter column minimo set data type smallint;', /tipo/],
    ['do $$ begin delete from public.avisos; end $$;', /DO/],
    ['do $x$ begin null; end $x$;', /DO/],
  ])('frena: %s', (sql, motivo) => {
    expect(loQueBorra(sql).join(' ')).toMatch(motivo);
  });
});

describe('lo que pasa sin frenar', () => {
  it.each([
    'drop policy eventos_ver on public.eventos; create policy eventos_ver on public.eventos for select using (true);',
    'alter table public.avisos drop constraint avisos_tipo_check;',
    'drop trigger if exists t on public.eventos;',
    'drop function if exists public.x();',
    'drop view if exists public.v;',
    'alter table public.perfiles alter column area drop not null;',
    'create table public.t (id uuid references public.eventos (id) on delete cascade);',
    'insert into public.avisos (perfil_id, tipo) values ($1, $2) on conflict do nothing;',
    "comment on table public.t is 'Aquí no se hace delete from public.eventos ni drop table';",
    '-- update public.perfiles set nombre = null;\nselect 1;',
    '/* truncate public.avisos; */ select 1;',
    `create function public.limpiar() returns void language plpgsql as $$
       begin delete from public.avisos where leido_en < now() - interval '30 days'; update public.eventos set cancelado = true where false; end $$;`,
    `create function public.f() returns void language sql as $cuerpo$ truncate public.avisos $cuerpo$;`,
  ])('pasa: %s', (sql) => {
    expect(loQueBorra(sql)).toEqual([]);
  });
});

describe('las migraciones que ya existen', () => {
  const frenadas = readdirSync(MIGRACIONES).sort()
    .filter((archivo) => loQueBorra(readFileSync(join(MIGRACIONES, archivo), 'utf8')).length > 0);

  it('solo frenan las dos viejas que de verdad cambiaron o borraron datos', () => {
    expect(frenadas).toEqual(['20261019230000_varios_intereses.sql', '20261020020000_quitar_area.sql']);
  });
});
