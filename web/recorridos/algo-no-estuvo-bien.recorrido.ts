/**
 * RECORRIDO "SI ALGO NO ESTUVO BIEN" (s67-2): quien organiza ya tenía un presencial aprobado y Dos, que llegó,
 *   contestó "Algo no estuvo bien". Su próximo presencial nace en revisión: quien organiza lee que una persona de
 *   DORA lo mira primero y que mientras tanto puede armar unas ganas virtuales, sin saber quién ni qué. La admin lo
 *   ve en /admin/cuidado como "Su próximo presencial espera tu revisión", lo aprueba ahí mismo y las ganas quedan
 *   abiertas. /familias dice que si algo falla, una persona lo mira antes del próximo encuentro.
 *   Las cuentas y las ganas nacen aquí; al final las ganas se cancelan.
 */
import { expect, test } from '@playwright/test';
import { LINEA_PARA_FAMILIAS, TEXTO_ESPERA_POR_REPORTE, TEXTOS_MIENTRAS_ESPERA } from '../src/dominio/revision-por-reporte';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, crearCuenta, horasDesdeAhora, iniciarSesion, PERSONAS, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const ADMIN: Persona = { numero: 32, nombre: 'Prueba Treinta y Dos', correo: 'prueba32@dora.test' };
const ORGANIZA: Persona = { numero: 33, nombre: 'Prueba Treinta y Tres', correo: 'prueba33@dora.test' };
const PRIMERO = 'Ajedrez que ya pasó';
const PROXIMO = 'Ajedrez otra vez';
const DETALLE = 'Prueba: cambió el lugar a última hora.';

test('Si algo no estuvo bien · el próximo presencial lo mira una persona y se aprueba desde Cuidado', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const adminId = await crearCuenta(ADMIN);
  const organizaId = await crearCuenta(ORGANIZA);
  expect((await base.from('admins').insert({ perfil_id: adminId })).error).toBeNull();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: dos } = await base.from('perfiles').select('id').eq('nombre', PERSONAS[1].nombre).single();
  const ganas = (titulo: string) => ({
    titulo, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(96), cierra_en: enHoras(48), minimo: 5,
    organizador_id: organizaId, proposito: 'Jugar ajedrez con gente nueva de la zona.',
  });

  // Su primer presencial se aprobó y ya pasó; Dos llegó y contó que algo no estuvo bien.
  const { data: primero, error } = await base.from('eventos').insert(ganas(PRIMERO)).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', primero!.id)).error).toBeNull();
  expect((await base.from('eventos').update({ inicia_en: enHoras(-48), cierra_en: enHoras(-72) }).eq('id', primero!.id)).error).toBeNull();
  expect((await base.from('llegadas').insert({ evento_id: primero!.id, perfil_id: dos!.id })).error).toBeNull();
  expect((await base.from('todo_bien').insert({ evento_id: primero!.id, perfil_id: dos!.id, bien: false, detalle: DETALLE })).error).toBeNull();

  // Arma otro presencial: nace en revisión aunque ya tenía uno aprobado.
  const { data: proximo, error: errorProximo } = await base.from('eventos').insert(ganas(PROXIMO)).select('id, revision').single();
  expect(errorProximo).toBeNull();
  expect(proximo!.revision).toBe('pendiente');

  const contextos = await Promise.all([
    browser.newContext({ storageState: await iniciarSesion(ADMIN) }),
    browser.newContext({ storageState: await iniciarSesion(ORGANIZA) }),
  ]);
  try {
    const [admin, organiza] = await Promise.all(contextos.map((c) => c.newPage()));

    // 1. Quien organiza: un mensaje con camino, sin quién ni qué.
    await organiza.goto(`/eventos/${proximo!.id}`);
    await expect(organiza.getByText(TEXTOS_MIENTRAS_ESPERA.otra_mirada)).toBeVisible();
    await expect(organiza.getByText(PERSONAS[1].nombre)).toHaveCount(0);
    await expect(organiza.getByText(DETALLE)).toHaveCount(0);
    await expect(organiza.getByText(/no estuvo bien/i)).toHaveCount(0);
    await sinDesborde(organiza);
    await capturar(organiza, 'algo-no-estuvo-bien-1-quien-organiza');

    // 2. La admin lo ve en Cuidado, arriba de lo que contaron, y lo aprueba ahí mismo.
    await admin.goto('/admin/cuidado');
    await expect(admin.getByRole('heading', { name: TEXTO_ESPERA_POR_REPORTE })).toBeVisible();
    const espera = admin.getByRole('list', { name: 'Esperan por un reporte' }).getByRole('listitem').filter({ hasText: PROXIMO });
    await expect(espera.getByText(TEXTO_ESPERA_POR_REPORTE)).toBeVisible();
    await expect(admin.getByRole('list', { name: 'Algo no estuvo bien' }).getByText(DETALLE)).toBeVisible();
    await sinDesborde(admin);
    await capturar(admin, 'algo-no-estuvo-bien-2-cuidado');
    await admin.getByRole('button', { name: `Aprobar ${PROXIMO}` }).click();
    await expect(espera).toHaveCount(0);
    await expect(admin.getByRole('heading', { name: TEXTO_ESPERA_POR_REPORTE })).toHaveCount(0);
    const { data: aprobado } = await base.from('eventos').select('revision').eq('id', proximo!.id).single();
    expect(aprobado!.revision).toBe('aprobada');

    // 3. Las ganas quedan abiertas y el mensaje ya no está.
    await organiza.reload();
    await expect(organiza.getByText(TEXTOS_MIENTRAS_ESPERA.otra_mirada)).toHaveCount(0);

    // 4. /familias lo cuenta.
    await organiza.goto('/familias');
    await expect(organiza.getByText(LINEA_PARA_FAMILIAS, { exact: false })).toBeVisible();
    await sinDesborde(organiza);
  } finally {
    await base.from('eventos').update({ cancelado: true }).in('id', [primero!.id, proximo!.id]);
    await Promise.all(contextos.map((c) => c.close()));
  }
});
