/**
 * RECORRIDO BORRAR MI CUENTA (s45-2): una persona de prueba creada aquí abre su perfil, toca
 *   "Borrar mi cuenta", ve qué pasa, prueba con otra palabra (el botón sigue apagado), escribe BORRAR
 *   y confirma. Tiene una foto en una salida: al borrar la cuenta, el archivo también se va. Llega a Para vos sin sesión con "Tu cuenta se borró", y con esa misma cuenta ya no se entra.
 *   No toca a las demás personas de prueba: la cuenta nace y se borra dentro del recorrido.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, iniciarSesion, type Persona } from './personas';

const FOTO = path.join(__dirname, 'foto-de-prueba.jpg');
const VEINTE: Persona = { numero: 20, nombre: 'Prueba Veinte', correo: 'prueba20@dora.test' };

/** Le pone una salida con una foto de prueba. Devuelve la carpeta donde quedó el archivo. */
async function salidaConFoto(base: ReturnType<typeof baseLocal>, perfilId: string): Promise<string> {
  const { data: salida, error } = await base.from('salidas').insert({ perfil_id: perfilId, titulo: 'Salida de prueba' }).select('id').single();
  expect(error).toBeNull();
  const carpeta = `${perfilId}/${salida!.id}`;
  const ruta = `${carpeta}/foto.jpg`;
  expect((await base.storage.from('salidas').upload(ruta, readFileSync(FOTO), { contentType: 'image/jpeg' })).error).toBeNull();
  expect((await base.from('salida_fotos').insert({ salida_id: salida!.id, perfil_id: perfilId, ruta, orden: 0 })).error).toBeNull();
  const { data: archivos } = await base.storage.from('salidas').list(carpeta);
  expect(archivos, 'la foto tenía que estar antes de borrar').toHaveLength(1);
  return carpeta;
}

test('Borrar mi cuenta · escribe BORRAR, se borra y ya no entra', async ({ browser }) => {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: VEINTE.correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  const id = data.user!.id;
  const perfil = { id, nombre: VEINTE.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  const carpeta = await salidaConFoto(base, id);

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
    const { data: archivos, error: alListar } = await base.storage.from('salidas').list(carpeta);
    expect(alListar).toBeNull();
    expect(archivos, 'la foto se tenía que borrar con la cuenta').toEqual([]);
    await expect(iniciarSesion(VEINTE)).rejects.toThrow();
  } finally {
    await contexto.close();
    await base.auth.admin.deleteUser(id).catch(() => undefined);
  }
});
