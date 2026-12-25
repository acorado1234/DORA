/**
 * RECORRIDO "DE DÓNDE LLEGAN" (t05): alguien toca el enlace de la bio de TikTok (/se-arma?de=tiktok), crea su perfil
 *   y en /admin/cuaderno "Llegaron por TikTok" sube en 1. Quien no es admin no ve la tarjeta.
 *   También: las ganas con ?de=tiktok guardan el origen; un valor raro, no. /recien-llegue guarda "recien_llegue" sin ?de
 *   y el cuaderno tiene su tarjeta "Llegaron por Recién llegué" (s68-2).
 *   Las dos cuentas nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, iniciarSesion, PERSONAS, sesionDe, type Persona } from './personas';

const VEINTICINCO: Persona = { numero: 25, nombre: 'Prueba Veinticinco', correo: 'prueba25@dora.test' };
const VEINTISEIS: Persona = { numero: 26, nombre: 'Prueba Veintiséis', correo: 'prueba26@dora.test' };

async function crearCuenta(p: Persona): Promise<string> {
  const { data, error } = await baseLocal().auth.admin.createUser({ email: p.correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  return data.user!.id;
}

const tarjeta = (pagina: Page) => pagina.getByRole('region', { name: 'Llegaron por TikTok' });

/** Abre el cuaderno y lee cuántas personas crearon su perfil desde TikTok. */
async function perfilesPorTikTok(admin: Page): Promise<number> {
  await admin.goto('/admin/cuaderno');
  const primera = tarjeta(admin).getByRole('listitem').first();
  await expect(primera).toContainText('Crearon su perfil');
  return Number((await primera.innerText()).match(/\d+/)![0]);
}

test('De dónde llegan · entra por /se-arma?de=tiktok, crea su perfil y el cuaderno lo cuenta', async ({ browser }) => {
  const base = baseLocal();
  const adminId = await crearCuenta(VEINTISEIS);
  const nuevaId = await crearCuenta(VEINTICINCO);
  const perfil = { id: adminId, nombre: VEINTISEIS.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  expect((await base.from('admins').insert({ perfil_id: adminId })).error).toBeNull();

  const contextoAdmin = await browser.newContext({ storageState: await iniciarSesion(VEINTISEIS) });
  const contextoDos = await browser.newContext({ storageState: sesionDe(PERSONAS[1]) });
  const contexto = await browser.newContext();
  const origenGuardado = async () => (await contexto.cookies()).find((c) => c.name === 'dora_origen')?.value;
  try {
    const admin = await contextoAdmin.newPage();
    const antes = await perfilesPorTikTok(admin);

    // Sin cuenta: un valor raro no se guarda; el de la lista sí, en unas ganas y en el enlace de la bio.
    const nueva = await contexto.newPage();
    await nueva.goto('/se-arma?de=cualquiera');
    expect(await origenGuardado()).toBeUndefined();
    await nueva.goto('/eventos/00000000-0000-0000-0000-000000000000?de=tiktok');
    expect(await origenGuardado()).toBe('tiktok');
    await nueva.goto('/recien-llegue');
    expect(await origenGuardado()).toBe('recien_llegue');
    await contexto.clearCookies();
    await nueva.goto('/se-arma?de=tiktok');
    await expect(nueva.getByRole('heading', { name: '¿Se arma o no se arma?' })).toBeVisible();
    expect(await origenGuardado()).toBe('tiktok');

    // Entra en el mismo navegador y completa su perfil: el origen queda anotado y la cookie se va.
    await contexto.addCookies((await iniciarSesion(VEINTICINCO)).cookies);
    await nueva.goto('/bienvenida');
    await nueva.getByLabel('Tu nombre').fill(VEINTICINCO.nombre);
    await nueva.getByLabel('Deporte').check();
    await nueva.getByLabel(/Tengo 18 años o más/).check();
    await nueva.getByRole('button', { name: 'Entrar a DORA' }).click();
    // Solo miró la lista, sin tocar "Tengo ganas de otra cosa": sigue el paso de siempre, no el formulario.
    await expect(nueva).toHaveURL(/\/bienvenida\/salidas$/);
    expect(await origenGuardado()).toBeUndefined();

    // El admin ve una persona más; todavía no se sumó a nada.
    expect(await perfilesPorTikTok(admin)).toBe(antes + 1);
    await expect(tarjeta(admin).getByRole('listitem')).toHaveCount(3);
    const recienLlegue = admin.getByRole('region', { name: 'Llegaron por Recién llegué' });
    await expect(recienLlegue.getByRole('listitem')).toHaveCount(3);
    await expect(recienLlegue.getByRole('listitem').first()).toContainText('Crearon su perfil');
    await tarjeta(admin).scrollIntoViewIfNeeded();
    await capturarPantalla(admin, 'de-donde-llegan');
    await sinDesborde(admin);

    const dos = await contextoDos.newPage();
    await dos.goto('/admin/cuaderno');
    await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
    await expect(tarjeta(dos)).toHaveCount(0);
  } finally {
    for (const c of [contexto, contextoAdmin, contextoDos]) await c.close();
    for (const id of [nuevaId, adminId]) expect((await base.auth.admin.deleteUser(id)).error).toBeNull();
  }
});
