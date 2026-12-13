/**
 * RECORRIDO /admin/lugares CON "VER MÁS" (s5-13, parte 2): 35 lugares de prueba (apagados, para no meterse en el
 *   catálogo de otros recorridos; de dos en dos con la misma hora). Una admin creada aquí ve de a 30 y con "Ver más"
 *   llega a todos, cada uno una sola vez. Quien no es admin sigue viendo "no disponible".
 *   La cuenta y los lugares nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, CONTRASENA, iniciarSesion, PERSONAS, sesionDe, type Persona } from './personas';

const VEINTICUATRO: Persona = { numero: 24, nombre: 'Prueba Veinticuatro', correo: 'prueba24@dora.test' };
const CUANTOS = 35;
const marca = Date.now().toString(36);
const nombre = (n: number) => `Lugar vm ${marca} ${String(n).padStart(2, '0')}`;

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, archivo: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${archivo}.png`), fullPage: true });

const lista = (pagina: Page) => pagina.getByRole('list', { name: 'Lugares del catálogo' });

/** Los nombres de los lugares de prueba que se ven en la lista. */
async function dePruebaVisibles(pagina: Page): Promise<string[]> {
  const texto = await lista(pagina).innerText();
  return texto.match(new RegExp(`Lugar vm ${marca} \\d{2}`, 'g')) ?? [];
}

test('Admin · lugares de a 30 y "Ver más" trae los que faltan, sin repetir ni saltar', async ({ browser }) => {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: VEINTICUATRO.correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  const perfilId = data.user!.id;
  const perfil = { id: perfilId, nombre: VEINTICUATRO.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  expect((await base.from('admins').insert({ perfil_id: perfilId })).error).toBeNull();

  const ahora = Date.now();
  const { error: errorLugares } = await base.from('lugares').insert(
    Array.from({ length: CUANTOS }, (_, i) => ({
      nombre: nombre(i + 1), tipo: 'biblioteca', direccion: 'Calle de prueba 1', zona: 'Zona 1', se_consume: false, activo: false,
      creado: new Date(ahora + 3_600_000 - Math.floor((i + 1) / 2) * 60_000).toISOString(),
    })),
  );
  expect(errorLugares).toBeNull();

  const [, DOS] = PERSONAS;
  const contextoDos = await browser.newContext({ storageState: sesionDe(DOS) });
  const contexto = await browser.newContext({ storageState: await iniciarSesion(VEINTICUATRO) });
  try {
    const dos = await contextoDos.newPage();
    await dos.goto('/admin/lugares');
    await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
    await expect(lista(dos)).toHaveCount(0);

    const admin = await contexto.newPage();
    await admin.goto('/admin/lugares');
    await expect(admin.getByText(nombre(1), { exact: true })).toBeVisible();
    await expect(lista(admin).getByRole('listitem')).toHaveCount(30);
    const vistos = await dePruebaVisibles(admin);
    expect(vistos).toHaveLength(30);
    const verMas = admin.getByRole('link', { name: 'Ver más' });
    expect((await verMas.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await sinDesborde(admin);
    await capturar(admin, 'admin-lugares-primera-pagina');

    // Los de prueba son los más nuevos: la 2.ª página trae los 5 que faltan (después vienen los de preparar).
    await verMas.click();
    await expect(admin).toHaveURL(/\?antes=/);
    await expect(admin.getByText(nombre(CUANTOS), { exact: true })).toBeVisible();
    vistos.push(...(await dePruebaVisibles(admin)));
    expect(vistos.sort(), 'cada lugar una sola vez').toEqual(Array.from({ length: CUANTOS }, (_, i) => nombre(i + 1)));
    await sinDesborde(admin);
    await capturar(admin, 'admin-lugares-ver-mas');

    await admin.goto('/admin/lugares?antes=cualquier-cosa');
    expect(await dePruebaVisibles(admin)).toHaveLength(30);
  } finally {
    await contextoDos.close();
    await contexto.close();
    await base.from('lugares').delete().like('nombre', `Lugar vm ${marca} %`);
    await base.from('admins').delete().eq('perfil_id', perfilId);
    await base.auth.admin.deleteUser(perfilId).catch(() => undefined);
  }
});
