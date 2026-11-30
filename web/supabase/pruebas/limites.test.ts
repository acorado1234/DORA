/**
 * LÍMITES DE TEXTO: lo que el formulario deja escribir (dominio/) tiene que caber en lo que
 * la base acepta (los CHECK de las migraciones). Si el dominio deja pasar algo que la base
 * rechaza, la persona llena todo bien y le sale un error feo al guardar.
 * Lee los CHECK de la base armada en memoria con todas las migraciones.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DESCRIPCION_MAX, NOMBRE_COMUNIDAD_MAX, NOMBRE_COMUNIDAD_MIN } from '@/dominio/comunidades';
import {
  DESCRIPCION_EVENTO_MAX, MINIMO_EVENTO_MAX, PROPOSITO_MAX, PROPOSITO_MIN,
  PUNTO_ENCUENTRO_MAX, PUNTO_ENCUENTRO_MIN, TITULO_EVENTO_MAX, TITULO_EVENTO_MIN,
} from '@/dominio/eventos';
import { DETALLE_TODO_BIEN_MAX, SENA_MAX, SENA_MIN } from '@/dominio/llegadas';
import { DIRECCION_LUGAR_MAX, DIRECCION_LUGAR_MIN, NOMBRE_LUGAR_MAX, NOMBRE_LUGAR_MIN, ZONA_LUGAR_MAX } from '@/dominio/lugares';
import { NOMBRE_MAX, NOMBRE_MIN } from '@/dominio/perfiles';
import { WEB_MAX } from '@/dominio/redes';
import { baseConTodasLasMigraciones } from './base-en-memoria';

type Limites = { min: number | null; max: number | null };

let db: PGlite;

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
});

afterAll(async () => {
  await db?.close();
});

/** Los CHECK de una tabla, como los escribe Postgres (ej. "char_length(nombre) >= 3"). */
async function checksDe(tabla: string): Promise<string[]> {
  const { rows } = await db.query<{ def: string }>(
    `select pg_get_constraintdef(oid) as def from pg_constraint where contype = 'c' and conrelid = $1::regclass`,
    [`public.${tabla}`],
  );
  return rows.map((r) => r.def);
}

/** Saca el mínimo y el máximo que la base pone a una expresión (ej. "char_length(nombre)"). */
function limitesEn(checks: string[], expresion: string): Limites {
  const limites: Limites = { min: null, max: null };
  const escapada = expresion.replace(/[()]/g, '\\$&');
  for (const def of checks) {
    for (const [, op, n] of def.matchAll(new RegExp(`${escapada} (>=|<=) (\\d+)`, 'g'))) {
      if (op === '>=') limites.min = Number(n);
      else limites.max = Number(n);
    }
  }
  return limites;
}

/** Lo que deja el dominio cabe en lo que acepta la base: mínimo igual o mayor, máximo igual o menor. */
async function esperarQueQuepa(tabla: string, expresion: string, dominio: { min?: number; max: number }) {
  const base = limitesEn(await checksDe(tabla), expresion);
  expect(base.max, `${tabla}.${expresion} no tiene máximo en la base`).not.toBeNull();
  expect(dominio.max).toBeLessThanOrEqual(base.max!);
  if (base.min !== null) {
    expect(dominio.min, `${tabla}.${expresion}: la base pide mínimo ${base.min} y el dominio no`).toBeDefined();
    expect(dominio.min!).toBeGreaterThanOrEqual(base.min);
  }
}

const largo = (columna: string) => `char_length(${columna})`;
const largoSinEspacios = (columna: string) => `char_length(btrim(${columna}))`;

describe('lo que deja el formulario cabe en la base', () => {
  it('perfil: nombre', async () => {
    await esperarQueQuepa('perfiles', largo('nombre'), { min: NOMBRE_MIN, max: NOMBRE_MAX });
  });

  it('comunidad: nombre, descripción y web', async () => {
    await esperarQueQuepa('comunidades', largo('nombre'), { min: NOMBRE_COMUNIDAD_MIN, max: NOMBRE_COMUNIDAD_MAX });
    await esperarQueQuepa('comunidades', largo('descripcion'), { max: DESCRIPCION_MAX });
    await esperarQueQuepa('comunidades', largo('web'), { max: WEB_MAX });
  });

  it('ganas: título, descripción y propósito', async () => {
    await esperarQueQuepa('eventos', largo('titulo'), { min: TITULO_EVENTO_MIN, max: TITULO_EVENTO_MAX });
    await esperarQueQuepa('eventos', largo('descripcion'), { max: DESCRIPCION_EVENTO_MAX });
    await esperarQueQuepa('eventos', largo('proposito'), { min: PROPOSITO_MIN, max: PROPOSITO_MAX });
  });

  it('ganas: el mínimo de gente no pasa del tope de la base', async () => {
    const base = limitesEn(await checksDe('eventos'), 'minimo');
    expect(base.max).not.toBeNull();
    expect(MINIMO_EVENTO_MAX).toBeLessThanOrEqual(base.max!);
  });

  it('lugar: nombre, dirección y zona', async () => {
    await esperarQueQuepa('lugares', largo('nombre'), { min: NOMBRE_LUGAR_MIN, max: NOMBRE_LUGAR_MAX });
    await esperarQueQuepa('lugares', largo('direccion'), { min: DIRECCION_LUGAR_MIN, max: DIRECCION_LUGAR_MAX });
    await esperarQueQuepa('lugares', largo('zona'), { max: ZONA_LUGAR_MAX });
  });

  it('encuentro: punto de encuentro, seña y "todo bien"', async () => {
    await esperarQueQuepa('puntos_encuentro', largoSinEspacios('texto'), { min: PUNTO_ENCUENTRO_MIN, max: PUNTO_ENCUENTRO_MAX });
    await esperarQueQuepa('senas', largoSinEspacios('texto'), { min: SENA_MIN, max: SENA_MAX });
    await esperarQueQuepa('todo_bien', largo('detalle'), { max: DETALLE_TODO_BIEN_MAX });
  });
});

describe('cómo se leen los límites', () => {
  it('saca mínimo y máximo de un between y no confunde columnas', () => {
    const checks = [
      'CHECK (((char_length(nombre) >= 3) AND (char_length(nombre) <= 80)))',
      'CHECK (((descripcion IS NULL) OR (char_length(descripcion) <= 600)))',
    ];
    expect(limitesEn(checks, 'char_length(nombre)')).toEqual({ min: 3, max: 80 });
    expect(limitesEn(checks, 'char_length(descripcion)')).toEqual({ min: null, max: 600 });
    expect(limitesEn(checks, 'char_length(web)')).toEqual({ min: null, max: null });
  });
});
