/**
 * RECORRIDO COMUNIDADES CON "VER MÁS" (s5-12): 35 comunidades de prueba, las más nuevas de todas
 *   (de dos en dos con la misma hora, también justo en el corte). Una persona de prueba creada aquí, que no está en ninguna,
 *   ve 30, toca "Ver más" y ve las 5 que faltan: entre las dos páginas, cada una una sola vez.
 *   No toca a las demás personas de prueba: la cuenta y las comunidades nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, CONTRASENA, iniciarSesion, type Persona } from './personas';

const VEINTIDOS: Persona = { numero: 22, nombre: 'Prueba Veintidós', correo: 'prueba22@dora.test' };
const CUANTAS = 35;
const nombre = (n: number) => `Comunidad de prueba ${String(n).padStart(2, '0')}`;

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, archivo: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${archivo}.png`), fullPage: true });

/** Los nombres de las comunidades de prueba que se ven en la página. */
async function dePruebaVisibles(pagina: Page): Promise<string[]> {
  const texto = await pagina.locator('main').innerText();
  return texto.match(/Comunidad de prueba \d{2}/g) ?? [];
}

test('Comunidades · se ven 30 y "Ver más" trae las 5 que faltan, sin repetir ni saltar', async ({ browser }) => {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: VEINTIDOS.correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  const perfilId = data.user!.id;
  const perfil = { id: perfilId, nombre: VEINTIDOS.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();

  const manana = Date.now() + 86_400_000;
  const marca = Date.now();
  const { data: comunidades, error: errorComunidades } = await base.from('comunidades').insert(
    Array.from({ length: CUANTAS }, (_, i) => ({
      slug: `ver-mas-prueba-${i + 1}-${marca}`, nombre: nombre(i + 1), tipo: 'abierta', area: 'lenguaje', departamento: 'Guatemala',
      creada: new Date(manana - Math.floor((i + 1) / 2) * 60_000).toISOString(),
    })),
  ).select('id');
  expect(errorComunidades).toBeNull();
  const ids = comunidades!.map((c) => c.id);

  const contexto = await browser.newContext({ storageState: await iniciarSesion(VEINTIDOS) });
  const veintidos = await contexto.newPage();
  try {
    await veintidos.goto('/comunidades');
    await expect(veintidos.getByText(nombre(1), { exact: true })).toBeVisible();
    const primera = await dePruebaVisibles(veintidos);
    expect(primera).toHaveLength(30);
    const verMas = veintidos.getByRole('link', { name: 'Ver más' });
    await expect(verMas).toBeVisible();
    expect((await verMas.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await sinDesborde(veintidos);
    await capturar(veintidos, 'comunidades-primera-pagina');

    await verMas.click();
    await expect(veintidos).toHaveURL(/\/comunidades\?antes=/);
    await expect(veintidos.getByText(nombre(CUANTAS), { exact: true })).toBeVisible();
    await expect(veintidos.getByText('Tus comunidades')).toHaveCount(0);
    const segunda = await dePruebaVisibles(veintidos);
    await sinDesborde(veintidos);
    await capturar(veintidos, 'comunidades-ver-mas');

    const todas = Array.from({ length: CUANTAS }, (_, i) => nombre(i + 1));
    expect([...primera, ...segunda].sort(), 'cada comunidad una sola vez').toEqual(todas);

    await veintidos.goto('/comunidades?antes=cualquier-cosa');
    await expect(veintidos.getByText(nombre(1), { exact: true })).toBeVisible();
    expect(await dePruebaVisibles(veintidos)).toHaveLength(30);

    await veintidos.goto(`/comunidades?antes=${encodeURIComponent(`2000-01-01T00:00:00Z_${ids[0]}`)}`);
    await expect(veintidos.getByText('Ya viste todas las comunidades')).toBeVisible();
  } finally {
    await contexto.close();
    await base.from('comunidades').delete().in('id', ids);
    await base.auth.admin.deleteUser(perfilId).catch(() => undefined);
  }
});
