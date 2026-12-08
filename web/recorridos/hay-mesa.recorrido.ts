/**
 * RECORRIDO "HAY MESA" (s36-1, pantalla): una admin guarda una mesa en /admin/lugares.
 *   Sin elegir día ni hora, el formulario dice qué falta. Con todo, la mesa sale en "Mesas guardadas"
 *   con su nota. "Quitar" la deja como "Quitada": en la base sigue (activo false), nunca se borra.
 *   Quien no es admin no ve la página. Sin desbordes a 390 px.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [, DOS, , , CINCO] = PERSONAS;
const NOTA = 'Mesa del fondo, a nombre de DORA';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

/** Pasado mañana, en hora de Guatemala (AAAA-MM-DD). */
function pasadoManana(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(new Date(Date.now() + 2 * 86_400_000));
}

test('Hay mesa: la admin guarda una mesa en un lugar aprobado y la quita sin borrarla', async ({ browser }) => {
  const base = baseLocal();
  const { data: perfil } = await base.from('perfiles').select('id').eq('nombre', CINCO.nombre).single();
  const { error: errorAdmin } = await base.from('admins').upsert({ perfil_id: perfil!.id }, { onConflict: 'perfil_id' });
  expect(errorAdmin).toBeNull();

  const dos = await (await browser.newContext({ storageState: sesionDe(DOS) })).newPage();
  await dos.goto('/admin/lugares');
  await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
  await expect(dos.getByRole('form', { name: 'Guardar una mesa' })).toHaveCount(0);
  await dos.context().close();

  const pagina = await (await browser.newContext({ storageState: sesionDe(CINCO) })).newPage();
  try {
    await pagina.goto('/admin/lugares');
    const formulario = pagina.getByRole('form', { name: 'Guardar una mesa' });
    await expect(formulario).toBeVisible();
    await formulario.getByLabel('Lugar').selectOption({ label: `${LUGAR_DE_PRUEBA} · Zona 1` });
    await formulario.getByRole('button', { name: 'Guardar la mesa' }).click();
    await expect(formulario.getByText('Elegí un día y una hora que todavía no hayan pasado.')).toBeVisible();

    await formulario.getByLabel('Día').fill(pasadoManana());
    await formulario.getByLabel('Hora').fill('18:30');
    await formulario.getByLabel('Cupo').fill('6');
    await formulario.getByLabel('Nota (opcional)').fill(NOTA);
    await formulario.getByRole('button', { name: 'Guardar la mesa' }).click();
    await expect(pagina.getByText(`Listo: la mesa en ${LUGAR_DE_PRUEBA} ya está guardada.`)).toBeVisible();

    const mesas = pagina.getByRole('list', { name: 'Mesas guardadas' });
    const fila = mesas.getByRole('listitem').filter({ hasText: NOTA });
    await expect(fila).toContainText('6 personas');
    await expect(fila).toContainText('18:30');
    await fila.scrollIntoViewIfNeeded();
    await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, 'hay-mesa-guardada.png'), fullPage: true });
    await sinDesborde(pagina);

    await fila.getByRole('button', { name: /^Quitar la mesa en / }).click();
    await expect(fila).toContainText('Quitada');
    await expect(fila.getByRole('button')).toHaveCount(0);
    const { data: guardada } = await base.from('huecos_lugar').select('activo').eq('nota', NOTA).single();
    expect(guardada?.activo, 'Quitar no borra: la mesa sigue, apagada').toBe(false);
  } finally {
    await pagina.context().close();
    await base.from('admins').delete().eq('perfil_id', perfil!.id);
  }
});
