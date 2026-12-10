/**
 * PRUEBA · SE LIBERÓ UN LUGAR (s47-1): validar_inscripcion() y se_armo() en una base en memoria con todas
 * las migraciones. Unas ganas presenciales de 5 ya se armaron y una persona dijo "No puedo" después de la
 * decisión: quedan 4. Felipe puede tomar el lugar hasta la última inscripción (1 h antes); después, no.
 * Unas ganas que nunca se armaron siguen cerradas tras la decisión.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baseConTodasLasMigraciones } from './base-en-memoria';

const PERSONAS = ['a', 'b', 'c', 'd', 'f'].map((l) => `00000000-0000-0000-0000-00000000000${l}`);
const [ANA, BETO, CARLA, DIEGO, FELIPE] = PERSONAS;
const CAFE = '00000000-0000-0000-0000-0000000000c1';
const ARMADA = '20000000-0000-0000-0000-000000000001';
const NUNCA = '20000000-0000-0000-0000-000000000002';
const YA_TARDE = '20000000-0000-0000-0000-000000000003';

let db: PGlite;

/** Felipe intenta sumarse con su sesión. */
async function felipeSeSuma(evento: string) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${FELIPE}', false);`);
  try {
    await db.query('insert into inscripciones (evento_id) values ($1)', [evento]);
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

/** Ganas presenciales con la decisión ya pasada y 4 inscritas (de 5), sin pasar por los triggers. */
async function ganasConCuatro(id: string, empiezaEn: string, seArmo: boolean) {
  await db.query(
    `insert into eventos (id, organizador_id, titulo, modalidad, lugar_id, inicia_en, cierra_en, minimo)
     values ($1, $2, 'Ajedrez en el café', 'presencial', $3, now() + $4::interval, now() + $4::interval - interval '1 day', 5)`,
    [id, ANA, CAFE, empiezaEn],
  );
  for (const perfil of [ANA, BETO, CARLA, DIEGO]) {
    await db.query('insert into inscripciones (evento_id, perfil_id) values ($1, $2)', [id, perfil]);
    if (seArmo) await db.query(`insert into avisos (perfil_id, tipo, evento_id) values ($1, 'se_armo', $2)`, [perfil, id]);
  }
}

const seArmoEnVista = async (id: string) =>
  (await db.query<{ se_armo: boolean }>('select se_armo from eventos_resumen where id = $1', [id])).rows[0].se_armo;

beforeAll(async () => {
  db = await baseConTodasLasMigraciones();
  await db.exec(`set session_replication_role = replica;`);
  for (const [i, id] of PERSONAS.entries()) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query(`insert into perfiles (id, nombre, rol, intereses, confirmo_mayoria_en) values ($1, $2, 'Docente', '{matematica}', now())`, [id, `Persona ${i + 1}`]);
  }
  await db.query(`insert into lugares (id, nombre, tipo, direccion, estado, activo) values ($1, 'Café de prueba', 'cafe', 'Zona 4, Ciudad', 'aprobado', true)`, [CAFE]);
  await ganasConCuatro(ARMADA, '3 hours', true);
  await ganasConCuatro(NUNCA, '3 hours', false);
  await ganasConCuatro(YA_TARDE, '30 minutes', true);
  await db.exec(`set session_replication_role = origin;`);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('se liberó un lugar', () => {
  it('la vista dice si unas ganas ya se armaron', async () => {
    expect(await seArmoEnVista(ARMADA)).toBe(true);
    expect(await seArmoEnVista(NUNCA)).toBe(false);
  });

  it('Felipe toma el lugar de unas ganas que ya se habían armado, antes de la última inscripción', async () => {
    await felipeSeSuma(ARMADA);
    const n = (await db.query<{ n: number }>('select public.cupos_ocupados($1) as n', [ARMADA])).rows[0].n;
    expect(Number(n)).toBe(5);
  });

  it('a menos de 1 h del encuentro presencial ya no se puede entrar', async () => {
    await expect(felipeSeSuma(YA_TARDE)).rejects.toThrow(/La inscripción ya cerró\./);
  });

  it('unas ganas que nunca se armaron siguen cerradas tras la decisión', async () => {
    await expect(felipeSeSuma(NUNCA)).rejects.toThrow(/no llegó a su mínimo/);
  });
});
