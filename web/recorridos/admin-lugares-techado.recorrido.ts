/**
 * RECORRIDO /admin/lugares · "TECHADO" (s52-1): una admin creada aquí marca un lugar como techado con el interruptor,
 *   recarga y lo ve guardado; lo vuelve a apagar. El interruptor mide 44 px o más y nada se desborda a 390 px.
 *   La cuenta y el lugar (apagado, para no meterse en el catálogo de otros recorridos) nacen y se borran aquí.
 */
import { expect, test } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, iniciarSesion, type Persona } from './personas';

const CUARENTA_Y_UNO: Persona = { numero: 41, nombre: 'Prueba Cuarentaiuno', correo: 'prueba41@dora.test' };
const NOMBRE = `Biblioteca techada ${Date.now().toString(36)}`;

test('Admin · marcar un lugar como techado y verlo guardado', async ({ browser }) => {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: CUARENTA_Y_UNO.correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  const perfilId = data.user!.id;
  const perfil = { id: perfilId, nombre: CUARENTA_Y_UNO.nombre, rol: 'Profesional', intereses: ['lectura'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  expect((await base.from('admins').insert({ perfil_id: perfilId })).error).toBeNull();
  const { data: lugar, error: errorLugar } = await base.from('lugares')
    .insert({ nombre: NOMBRE, tipo: 'biblioteca', direccion: 'Calle de prueba 1', zona: 'Zona 1', activo: false, creado: new Date(Date.now() + 7_200_000).toISOString() })
    .select('id').single();
  expect(errorLugar).toBeNull();

  const contexto = await browser.newContext({ storageState: await iniciarSesion(CUARENTA_Y_UNO) });
  try {
    const admin = await contexto.newPage();
    await admin.goto('/admin/lugares');
    const interruptor = admin.getByRole('switch', { name: `Techado: ${NOMBRE}` });
    await expect(interruptor).toHaveAttribute('aria-checked', 'false');
    expect((await interruptor.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await interruptor.click();
    await expect(interruptor).toHaveAttribute('aria-checked', 'true');
    await admin.reload();
    await expect(admin.getByRole('switch', { name: `Techado: ${NOMBRE}` })).toHaveAttribute('aria-checked', 'true');
    const { data: guardado } = await base.from('lugares').select('techado').eq('id', lugar!.id).single();
    expect(guardado!.techado).toBe(true);
    await sinDesborde(admin);
    await capturar(admin, 'admin-lugares-techado');

    await admin.getByRole('switch', { name: `Techado: ${NOMBRE}` }).click();
    await expect(admin.getByRole('switch', { name: `Techado: ${NOMBRE}` })).toHaveAttribute('aria-checked', 'false');
  } finally {
    await contexto.close();
    await base.from('lugares').delete().eq('id', lugar!.id);
    await base.from('admins').delete().eq('perfil_id', perfilId);
    await base.auth.admin.deleteUser(perfilId).catch(() => undefined);
  }
});
