/**
 * RECORRIDO "HORAS DE DORA" (s7-1): un admin abre /admin/horas (arranca vacía), agrega "Sábado 10:00" para una zona,
 *   la ve en la lista de esa zona, la apaga y la vuelve a encender; la misma hora otra vez la frena la base.
 *   Una persona sin admin no ve la sección. Crea su propia cuenta de admin y borra todo al final.
 */
import { expect, test } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, iniciarSesion, PERSONAS, sesionDe, type Persona } from './personas';

const ADMIN: Persona = { numero: 35, nombre: 'Prueba Treinta y Cinco', correo: 'prueba35@dora.test' };
const ZONA = 'Antigua';

test('/admin/horas · agrega Sábado 10:00 a una zona, la apaga y la enciende; sin admin no se ve', async ({ browser }) => {
  const base = baseLocal();
  const { data: cuenta, error: errorCuenta } = await base.auth.admin.createUser({ email: ADMIN.correo, password: CONTRASENA, email_confirm: true });
  expect(errorCuenta).toBeNull();
  const adminId = cuenta.user!.id;
  const perfil = { id: adminId, nombre: ADMIN.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  expect((await base.from('admins').insert({ perfil_id: adminId })).error).toBeNull();

  const contextoAdmin = await browser.newContext({ storageState: await iniciarSesion(ADMIN) });
  const contextoOtra = await browser.newContext({ storageState: sesionDe(PERSONAS[1]) });
  try {
    const admin = await contextoAdmin.newPage();
    await admin.goto('/admin/horas');
    await expect(admin.getByRole('heading', { name: 'Horas de DORA' })).toBeVisible();

    // Sin zona ni día: avisa y no guarda nada.
    await admin.getByRole('button', { name: 'Agregar la hora' }).click();
    await expect(admin.getByText('Elegí una zona de la lista.')).toBeVisible();

    const agregar = async () => {
      await admin.getByLabel('Zona').selectOption(ZONA);
      await admin.getByLabel('Día').selectOption({ label: 'Sábado' });
      await admin.getByLabel('Hora', { exact: true }).fill('10:00');
      await admin.getByRole('button', { name: 'Agregar la hora' }).click();
    };
    await agregar();
    await expect(admin.getByRole('status')).toContainText(`Sábado 10:00 en ${ZONA} ya es hora de DORA`);
    const zona = admin.getByRole('region', { name: ZONA });
    await expect(zona).toContainText('Sábado 10:00');
    await capturarPantalla(admin, 'horas-dora-admin');
    await sinDesborde(admin);

    // La misma hora otra vez: la base la frena y la pantalla lo dice.
    await agregar();
    await expect(admin.getByText('Esa hora ya está en esa zona')).toBeVisible();

    await zona.getByRole('button', { name: `Apagar Sábado 10:00 en ${ZONA}` }).click();
    await expect(zona).toContainText('apagada');
    await zona.getByRole('button', { name: `Encender Sábado 10:00 en ${ZONA}` }).click();
    await expect(zona.getByRole('button', { name: `Apagar Sábado 10:00 en ${ZONA}` })).toBeVisible();

    const otra = await contextoOtra.newPage();
    await otra.goto('/admin/horas');
    await expect(otra.getByRole('heading', { name: 'Horas de DORA' })).toHaveCount(0);
    await expect(otra.getByText('Sábado 10:00')).toHaveCount(0);
  } finally {
    for (const c of [contextoAdmin, contextoOtra]) await c.close();
    await base.from('horas_dora').delete().eq('zona', ZONA);
    expect((await base.auth.admin.deleteUser(adminId)).error).toBeNull();
  }
});
