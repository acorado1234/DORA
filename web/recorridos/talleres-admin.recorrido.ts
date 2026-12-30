/**
 * RECORRIDO "PANEL DE TALLERES" (s69-3): un admin abre /admin/talleres, crea un taller eligiendo unas ganas aprobadas,
 *   ve su enlace /taller/CODIGO para copiar, "Proyectar" le abre /taller/CODIGO/pantalla, "Imprimir hoja" /taller/CODIGO/hoja,
 *   "Copiar mensaje para el colegio" copia un texto con los enlaces de la pantalla y de la hoja, y lo apaga; entonces /taller/CODIGO dice "Este enlace de taller ya no está activo".
 *   En /admin/cuaderno, "Llegaron por taller" muestra los conteos de ese taller, sin nombres de personas.
 *   Una persona sin admin no ve ninguna de las dos páginas. Crea su propia cuenta de admin y sus ganas, y las borra al final.
 */
import { expect, test } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, horasDesdeAhora, iniciarSesion, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const ADMIN: Persona = { numero: 34, nombre: 'Prueba Treinta y Cuatro', correo: 'prueba34@dora.test' };
const GANAS = 'Café del panel de talleres';
const NOMBRE = 'IA · Colegio del panel';
const CODIGO = 'PANEL27';

test('/admin/talleres · crea un taller, copia su enlace, lo apaga y el Cuaderno lo cuenta', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: cuenta, error: errorCuenta } = await base.auth.admin.createUser({ email: ADMIN.correo, password: CONTRASENA, email_confirm: true });
  expect(errorCuenta).toBeNull();
  const adminId = cuenta.user!.id;
  const perfil = { id: adminId, nombre: ADMIN.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  expect((await base.from('admins').insert({ perfil_id: adminId })).error).toBeNull();
  // Organiza Uno (ya pasó su primer presencial): el primero de una cuenta nueva pide motivo y revisión.
  const { data: uno } = await base.from('perfiles').select('id').eq('nombre', PERSONAS[0].nombre).single();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: GANAS, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(30), cierra_en: enHoras(2), minimo: 5, organizador_id: uno!.id,
  }).select('id').single();
  expect(error).toBeNull();

  const contextoAdmin = await browser.newContext({ storageState: await iniciarSesion(ADMIN) });
  const contextoOtra = await browser.newContext({ storageState: sesionDe(PERSONAS[1]) });
  const contextoVisita = await browser.newContext();
  try {
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    const admin = await contextoAdmin.newPage();
    await admin.goto('/admin/talleres');
    await expect(admin.getByRole('heading', { name: 'Talleres' })).toBeVisible();
    await expect(admin.getByLabel('Código del enlace')).toHaveValue(/^[A-Z2-9]{6}$/);

    // Sin nombre: avisa y no crea nada.
    await admin.getByLabel('Ganas a las que lleva').selectOption(ganas!.id);
    await admin.getByRole('button', { name: 'Crear el taller' }).click();
    await expect(admin.getByText('Un nombre de 3 a 60 letras')).toBeVisible();

    await admin.getByLabel('Nombre').fill(NOMBRE);
    await admin.getByLabel('Código del enlace').fill(CODIGO.toLowerCase());
    await admin.getByLabel('Ganas a las que lleva').selectOption(ganas!.id);
    await admin.getByRole('button', { name: 'Crear el taller' }).click();
    await expect(admin.getByRole('status')).toContainText(`el taller ${NOMBRE} ya tiene su enlace`);
    const fila = admin.getByRole('list', { name: 'Talleres' }).getByRole('listitem').filter({ hasText: NOMBRE });
    await expect(fila).toContainText(`/taller/${CODIGO}`);
    await expect(fila).toContainText(`lleva a «${GANAS}»`);
    await expect(fila.getByRole('button', { name: `Copiar el enlace de ${NOMBRE}` })).toBeVisible();
    const [proyector] = await Promise.all([admin.waitForEvent('popup'), fila.getByRole('link', { name: `Proyectar ${NOMBRE}` }).click()]);
    await expect(proyector).toHaveURL(new RegExp(`/taller/${CODIGO}/pantalla$`));
    await expect(proyector.getByRole('heading', { name: NOMBRE })).toBeVisible();
    await proyector.close();
    const [hoja] = await Promise.all([admin.waitForEvent('popup'), fila.getByRole('link', { name: `Imprimir la hoja de ${NOMBRE}` }).click()]);
    await expect(hoja).toHaveURL(new RegExp(`/taller/${CODIGO}/hoja$`));
    await hoja.close();
    await contextoAdmin.grantPermissions(['clipboard-read', 'clipboard-write']);
    const copiarMensaje = fila.getByRole('button', { name: `Copiar el mensaje para el colegio de ${NOMBRE}` });
    await copiarMensaje.click();
    await expect(copiarMensaje).toHaveText('Copiado');
    const mensaje = await admin.evaluate(() => navigator.clipboard.readText());
    expect(mensaje).toContain(`/taller/${CODIGO}/pantalla`);
    expect(mensaje).toContain(`/taller/${CODIGO}/hoja`);
    expect(mensaje).toContain('lugar público');
    await capturarPantalla(admin, 'talleres-admin');
    await sinDesborde(admin);

    // El mismo código otra vez: la base lo frena y la pantalla lo dice.
    await admin.getByLabel('Nombre').fill('Otro taller');
    await admin.getByLabel('Código del enlace').fill(CODIGO);
    await admin.getByLabel('Ganas a las que lleva').selectOption(ganas!.id);
    await admin.getByRole('button', { name: 'Crear el taller' }).click();
    await expect(admin.getByText('Ese código ya lo tiene otro taller')).toBeVisible();

    const visita = await contextoVisita.newPage();
    await visita.goto(`/taller/${CODIGO}`);
    await expect(visita.getByRole('heading', { name: `Te invitó el taller de ${NOMBRE}` })).toBeVisible();

    await fila.getByRole('button', { name: `Apagar ${NOMBRE}` }).click();
    await expect(fila).toContainText('Apagado');
    await expect(fila.getByRole('button', { name: `Encender ${NOMBRE}` })).toBeVisible();
    await expect(fila.getByRole('link', { name: `Proyectar ${NOMBRE}` })).toHaveCount(0);
    await expect(fila.getByRole('link', { name: `Imprimir la hoja de ${NOMBRE}` })).toHaveCount(0);
    await expect(fila.getByRole('button', { name: `Copiar el mensaje para el colegio de ${NOMBRE}` })).toHaveCount(0);
    await visita.goto(`/taller/${CODIGO}`);
    await expect(visita.getByRole('heading', { name: 'Este enlace de taller ya no está activo' })).toBeVisible();

    await admin.goto('/admin/cuaderno');
    const porTaller = admin.getByRole('region', { name: 'Llegaron por taller' });
    await expect(porTaller.getByRole('heading', { name: NOMBRE })).toBeVisible();
    await expect(porTaller).toContainText('Crearon su perfil');
    await expect(porTaller).not.toContainText(PERSONAS[1].nombre);
    await porTaller.scrollIntoViewIfNeeded();
    await capturarPantalla(admin, 'cuaderno-por-taller');
    await sinDesborde(admin);

    const otra = await contextoOtra.newPage();
    for (const ruta of ['/admin/talleres', '/admin/cuaderno']) {
      await otra.goto(ruta);
      await expect(otra.getByRole('heading', { name: 'Talleres' })).toHaveCount(0);
      await expect(otra.getByText('Llegaron por taller')).toHaveCount(0);
    }
  } finally {
    for (const c of [contextoAdmin, contextoOtra, contextoVisita]) await c.close();
    await base.from('talleres').delete().eq('codigo', CODIGO);
    expect((await base.from('eventos').delete().eq('id', ganas!.id)).error).toBeNull();
    expect((await base.auth.admin.deleteUser(adminId)).error).toBeNull();
  }
});
