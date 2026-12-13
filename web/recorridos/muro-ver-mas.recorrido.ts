/**
 * RECORRIDO MURO CON "VER MÁS" (s5-13, parte 1): una comunidad de prueba ya nacida (3 miembros) con 35 publicaciones
 *   en su muro (de dos en dos con la misma hora, también justo en el corte, y de hace días para no chocar con el tope por hora).
 *   Una persona de prueba creada aquí, miembro, ve 30, toca "Ver más" y ve las 5 que faltan: cada una una sola vez.
 *   La cuenta, la comunidad y sus publicaciones nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, CONTRASENA, iniciarSesion, PERSONAS, type Persona } from './personas';

const VEINTITRES: Persona = { numero: 23, nombre: 'Prueba Veintitrés', correo: 'prueba23@dora.test' };
const CUANTAS = 35;
const texto = (n: number) => `Publicación de prueba ${String(n).padStart(2, '0')}`;

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, archivo: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${archivo}.png`), fullPage: true });

/** Los textos de las publicaciones de prueba que se ven en el muro. */
async function dePruebaVisibles(pagina: Page): Promise<string[]> {
  const muro = await pagina.locator('#muro').innerText();
  return muro.match(/Publicación de prueba \d{2}/g) ?? [];
}

test('Muro · se ven 30 publicaciones y "Ver más" trae las 5 que faltan, sin repetir ni saltar', async ({ browser }) => {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: VEINTITRES.correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  const perfilId = data.user!.id;
  const perfil = { id: perfilId, nombre: VEINTITRES.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();

  const [UNO, DOS] = PERSONAS;
  const { data: otros } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre]);
  const slug = `muro-ver-mas-${Date.now().toString(36)}`;
  const { data: comunidad, error: errorComunidad } = await base.from('comunidades')
    .insert({ slug, nombre: 'Muro de prueba', tipo: 'abierta', area: 'lenguaje', departamento: 'Guatemala', creada_por: perfilId }).select('id').single();
  expect(errorComunidad).toBeNull();
  // Con 3 miembros la comunidad nace y se abre su muro.
  for (const id of [perfilId, ...otros!.map((o) => o.id as string)]) {
    expect((await base.from('miembros').upsert({ comunidad_id: comunidad!.id, perfil_id: id }, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const haceDias = Date.now() - 3 * 86_400_000;
  expect((await base.from('publicaciones').insert(
    Array.from({ length: CUANTAS }, (_, i) => ({
      comunidad_id: comunidad!.id, autor_id: otros![0].id, texto: texto(i + 1), alcance: 'comunidad',
      creada: new Date(haceDias - Math.floor((i + 1) / 2) * 60_000).toISOString(),
    })),
  )).error).toBeNull();

  const contexto = await browser.newContext({ storageState: await iniciarSesion(VEINTITRES) });
  const veintitres = await contexto.newPage();
  try {
    await veintitres.goto(`/comunidades/${slug}`);
    // Primera visita después del nacimiento: primero la celebración.
    await veintitres.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
    await expect(veintitres.getByText(texto(1), { exact: true })).toBeVisible();
    const primera = await dePruebaVisibles(veintitres);
    expect(primera).toHaveLength(30);
    const verMas = veintitres.locator('#muro').getByRole('link', { name: 'Ver más' });
    await expect(verMas).toBeVisible();
    expect((await verMas.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await sinDesborde(veintitres);
    await capturar(veintitres, 'muro-primera-pagina');

    await verMas.click();
    await expect(veintitres).toHaveURL(/\?antes=.*#muro$/);
    await expect(veintitres.getByText(texto(CUANTAS), { exact: true })).toBeVisible();
    const segunda = await dePruebaVisibles(veintitres);
    await expect(veintitres.getByText('Ya viste todo el muro.')).toBeVisible();
    await sinDesborde(veintitres);
    await capturar(veintitres, 'muro-ver-mas');

    const todas = Array.from({ length: CUANTAS }, (_, i) => texto(i + 1));
    expect([...primera, ...segunda].sort(), 'cada publicación una sola vez').toEqual(todas);

    await veintitres.goto(`/comunidades/${slug}?antes=cualquier-cosa`);
    await expect(veintitres.getByText(texto(1), { exact: true })).toBeVisible();
    expect(await dePruebaVisibles(veintitres)).toHaveLength(30);
  } finally {
    await contexto.close();
    await base.from('publicaciones').delete().eq('comunidad_id', comunidad!.id);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    await base.auth.admin.deleteUser(perfilId).catch(() => undefined);
  }
});
