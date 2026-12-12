/**
 * PRUEBA · FOTO DE PERFIL (s50-2): perfil_fotos y el bucket "perfiles" en una base
 * en memoria con todas las migraciones. Ana sube y quita solo lo suyo, Beto la ve,
 * sin sesión nadie ve nada y una cuenta que no es 18+ (estudiante) no puede subir.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const ANA = '00000000-0000-0000-0000-00000000000a';
const BETO = '00000000-0000-0000-0000-00000000000b';
const ESTUDIANTE = '00000000-0000-0000-0000-00000000000e';
const FOTO_DE_ANA = `${ANA}/primera.jpg`;

let db: PGlite;

/** Corre una consulta con la sesión de alguien (o sin sesión, con null) y devuelve sus filas. */
async function como<T>(id: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role ${id ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${id ?? ''}', false);`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const subirArchivo = (id: string, ruta: string) =>
  como(id, `insert into storage.objects (bucket_id, name) values ('perfiles', $1)`, [ruta]);
const guardarFoto = (id: string, ruta: string) => como(id, 'insert into perfil_fotos (ruta) values ($1)', [ruta]);
const fotosQueVe = (id: string | null) => como<{ ruta: string }>(id, 'select ruta from perfil_fotos order by ruta');
const archivosQueVe = (id: string) => como<{ name: string }>(id, `select name from storage.objects where bucket_id = 'perfiles' order by name`);

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  // Hoy todo perfil confirmó 18+. Para probar la regla, esta base simula la cuenta de estudiante que vendrá.
  await db.exec(`alter table perfiles alter column confirmo_mayoria_en drop not null;`);
  await db.exec(`set session_replication_role = replica;`);
  for (const [id, nombre, mayoria] of [[ANA, 'Ana', 'now()'], [BETO, 'Beto', 'now()'], [ESTUDIANTE, 'Eli', 'null']]) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', ${mayoria})`, [id, nombre]);
  }
  await db.exec(`set session_replication_role = origin;`);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('foto de perfil', () => {
  it('Ana sube su foto y Beto, con sesión y 18+, la ve', async () => {
    await subirArchivo(ANA, FOTO_DE_ANA);
    await guardarFoto(ANA, FOTO_DE_ANA);
    expect(await fotosQueVe(ANA)).toEqual([{ ruta: FOTO_DE_ANA }]);
    expect(await fotosQueVe(BETO)).toEqual([{ ruta: FOTO_DE_ANA }]);
    expect(await archivosQueVe(BETO)).toEqual([{ name: FOTO_DE_ANA }]);
  });

  it('sin sesión no se lee ni la ruta ni el archivo', async () => {
    await expect(fotosQueVe(null)).rejects.toThrow(/permission denied/);
    await expect(como(null, `select name from storage.objects where bucket_id = 'perfiles'`)).rejects.toThrow(/permission denied/);
  });

  it('Beto no puede poner una foto en el perfil de Ana ni subir a su carpeta', async () => {
    await expect(subirArchivo(BETO, `${ANA}/de-beto.jpg`)).rejects.toThrow(/row-level security/);
    await expect(guardarFoto(BETO, `${ANA}/de-beto.jpg`)).rejects.toThrow();
    await expect(como(BETO, `insert into perfil_fotos (perfil_id, ruta) values ($1, $2)`, [ANA, `${ANA}/otra.jpg`])).rejects.toThrow(/permission denied/);
  });

  it('Beto no puede quitar la foto de Ana', async () => {
    await como(BETO, 'delete from perfil_fotos where ruta = $1', [FOTO_DE_ANA]);
    await como(BETO, `delete from storage.objects where bucket_id = 'perfiles' and name = $1`, [FOTO_DE_ANA]);
    expect(await fotosQueVe(ANA)).toEqual([{ ruta: FOTO_DE_ANA }]);
    expect(await archivosQueVe(ANA)).toEqual([{ name: FOTO_DE_ANA }]);
  });

  it('una cuenta de estudiante no puede subir foto: sin rostros de menores', async () => {
    const ruta = `${ESTUDIANTE}/yo.jpg`;
    await expect(subirArchivo(ESTUDIANTE, ruta)).rejects.toThrow(/row-level security/);
    await expect(guardarFoto(ESTUDIANTE, ruta)).rejects.toThrow(/row-level security/);
    expect(await fotosQueVe(ESTUDIANTE)).toEqual([]);
  });

  it('Ana quita su foto: la fila y el archivo se van', async () => {
    await como(ANA, 'delete from perfil_fotos where ruta = $1', [FOTO_DE_ANA]);
    await como(ANA, `delete from storage.objects where bucket_id = 'perfiles' and name = $1`, [FOTO_DE_ANA]);
    expect(await fotosQueVe(ANA)).toEqual([]);
    expect(await archivosQueVe(ANA)).toEqual([]);
  });

  it('al borrar la cuenta, sus fotos se van con ella', async () => {
    await subirArchivo(ANA, FOTO_DE_ANA);
    await guardarFoto(ANA, FOTO_DE_ANA);
    await como(ANA, `delete from storage.objects where bucket_id = 'perfiles' and name = $1`, [FOTO_DE_ANA]);
    await como(ANA, 'select public.borrar_mi_cuenta()');
    expect(await fotosQueVe(BETO)).toEqual([]);
    expect(await archivosQueVe(BETO)).toEqual([]);
  });
});
