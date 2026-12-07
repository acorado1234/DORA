/**
 * RECORRIDO BORRAR MI CUENTA (s45-2): una persona de prueba creada aquí abre su perfil, toca
 *   "Borrar mi cuenta", ve qué pasa, prueba con otra palabra (el botón sigue apagado), escribe BORRAR
 *   y confirma. Llega a Para vos sin sesión con "Tu cuenta se borró", y con esa misma cuenta ya no se entra.
 *   No toca a las demás personas de prueba: la cuenta nace y se borra dentro del recorrido.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, CONTRASENA, iniciarSesion, type Persona } from './personas';

const VEINTE: Persona = { numero: 20, nombre: 'Prueba Veinte', correo: 'prueba20@dora.test' };

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

async function capturar(pagina: Page, nombre: string) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });
}

test('Borrar mi cuenta · escribe BORRAR, se borra y ya no entra', async ({ browser }) => {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: VEINTE.correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  const id = data.user!.id;
  const perfil = { id, nombre: VEINTE.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();

  const contexto = await browser.newContext({ storageState: await iniciarSesion(VEINTE) });
  const veinte = await contexto.newPage();
  try {
    await veinte.goto('/perfil');
    await veinte.getByRole('link', { name: 'Borrar mi cuenta' }).click();
    await expect(veinte.getByRole('heading', { name: 'Borrar mi cuenta' })).toBeVisible();
    await expect(veinte.getByText('Esto no se puede deshacer.')).toBeVisible();
    await sinDesborde(veinte);

    const campo = veinte.getByLabel('Para confirmar, escribí BORRAR');
    const boton = veinte.getByRole('button', { name: 'Borrar mi cuenta' });
    await campo.fill('BORRA');
    await expect(boton).toBeDisabled();
    await campo.fill('BORRAR');
    await expect(boton).toBeEnabled();
    expect((await boton.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await capturar(veinte, 'borrar-cuenta');

    await boton.click();
    await expect(veinte.getByText('Tu cuenta se borró.', { exact: false })).toBeVisible();
    await expect(veinte.getByRole('link', { name: 'Entrar' }).first()).toBeVisible();
    await sinDesborde(veinte);

    const { data: queda } = await base.from('perfiles').select('id').eq('id', id).maybeSingle();
    expect(queda, 'el perfil se tenía que borrar').toBeNull();
    await expect(iniciarSesion(VEINTE)).rejects.toThrow();
  } finally {
    await contexto.close();
    await base.auth.admin.deleteUser(id).catch(() => undefined);
  }
});
