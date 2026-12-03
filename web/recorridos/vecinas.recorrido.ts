/**
 * RECORRIDO "COMUNIDADES VECINAS" (s41-1): dos comunidades abiertas de prueba, misma área y mismo departamento,
 *   con 3 miembros cada una. Cinco (admin por un rato) las ve como par en /admin/vecinas, sin nombres de personas;
 *   Uno (no admin) entra ahí y no ve nada. Al final se borran las dos comunidades.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  return contexto.newPage();
}

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const NOMBRES = ['Lectores vecinos Norte', 'Lectores vecinos Sur'];

test('Comunidades vecinas · solo el equipo ve los pares, sin personas', async ({ browser }) => {
  const [UNO, DOS, TRES, , CINCO] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const { data: comunidades, error } = await base.from('comunidades').insert(NOMBRES.map((nombre, i) => ({
    slug: `vecinas-prueba-${i}-${Date.now()}`, nombre, tipo: 'abierta', area: 'lenguaje', departamento: 'Sololá',
  }))).select('id');
  expect(error).toBeNull();
  const ids = comunidades!.map((c) => c.id);
  try {
    const miembros = ids.flatMap((comunidad_id) => [UNO, DOS, TRES].map((p) => ({ comunidad_id, perfil_id: idDe(p) })));
    expect((await base.from('miembros').upsert(miembros, { onConflict: 'comunidad_id,perfil_id' })).error).toBeNull();

    expect((await base.from('admins').insert({ perfil_id: idDe(CINCO) })).error).toBeNull();
    const cinco = await abrirComo(browser, CINCO);
    try {
      await cinco.goto('/admin/vecinas');
      await expect(cinco.getByRole('heading', { name: 'Comunidades vecinas' })).toBeVisible();
      const par = cinco.getByRole('list', { name: 'Comunidades vecinas' }).getByRole('listitem').filter({ hasText: NOMBRES[0] });
      await expect(par).toContainText(NOMBRES[1]);
      await expect(par).toContainText('Lenguaje · Sololá');
      await expect(par).toContainText('3 miembros');
      await expect(par).not.toContainText('Prueba');
      await cinco.screenshot({ path: path.join(CARPETA_CAPTURAS, 'vecinas-admin.png'), fullPage: true });
      await sinDesborde(cinco);
    } finally {
      await cinco.context().close();
      await base.from('admins').delete().eq('perfil_id', idDe(CINCO));
    }

    const uno = await abrirComo(browser, UNO);
    try {
      await uno.goto('/admin/vecinas');
      await expect(uno.getByRole('list', { name: 'Comunidades vecinas' })).toHaveCount(0);
      await expect(uno.getByText(NOMBRES[0])).toHaveCount(0);
    } finally {
      await uno.context().close();
    }
  } finally {
    await base.from('comunidades').delete().in('id', ids);
  }
});
