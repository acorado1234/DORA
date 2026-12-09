/**
 * RECORRIDO "HAY MESA EN IDEAS" (s36-2, pantalla): una mesa guardada en el lugar de prueba sale primero
 *   en "Ideas para esta semana" como "Hay mesa". Dos toca "Lo armo", elige comunidad y el formulario
 *   arranca con el lugar, día, hora y cupo de la mesa. Cuando unas ganas ya tomaron la mesa, Tres ve
 *   "Ya hay unas ganas así" (lleva a sumarse) y el enlace directo al formulario lo lleva a esas ganas.
 *   Ninguna tarjeta muestra "Faltan" ni "Yo también". Captura a 390 px sin desbordes.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, DOS, TRES] = PERSONAS;
const NOTA = 'Mesa junto a la ventana';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

/** Pasado mañana a las 18:30 de Guatemala (UTC-6). */
function pasadoMananaALas1830(): { iso: string; fecha: string } {
  const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(new Date(Date.now() + 2 * 86_400_000));
  return { fecha, iso: new Date(`${fecha}T18:30:00-06:00`).toISOString() };
}

test('Hay mesa en Ideas: "Lo armo" llena el formulario y una mesa tomada lleva a sumarse', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: uno } = await base.from('perfiles').select('id').eq('nombre', UNO.nombre).single();
  const cuando = pasadoMananaALas1830();
  // En la app la guarda una admin (creado_por = auth.uid()); con la llave local se dice quién.
  const { data: mesa, error } = await base.from('huecos_lugar')
    .insert({ lugar_id: lugar!.id, inicia_en: cuando.iso, cupo: 8, nota: NOTA, creado_por: uno!.id }).select('id').single();
  expect(error).toBeNull();

  const dos = await (await browser.newContext({ storageState: sesionDe(DOS) })).newPage();
  try {
    await dos.goto('/inicio');
    const ideas = dos.getByRole('region', { name: 'Ideas para esta semana' });
    const tarjeta = ideas.getByRole('listitem').filter({ hasText: NOTA });
    await expect(tarjeta).toContainText('Hay mesa');
    await expect(tarjeta).toContainText(LUGAR_DE_PRUEBA);
    await expect(tarjeta).toContainText('hasta 8 personas');
    await expect(ideas.getByText(/Faltan|Yo también/)).toHaveCount(0);
    const loArmo = tarjeta.getByRole('link', { name: `Lo armo: mesa en ${LUGAR_DE_PRUEBA}` });
    await loArmo.scrollIntoViewIfNeeded();
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'hay-mesa-ideas.png'), fullPage: true });
    await sinDesborde(dos);

    await loArmo.click();
    await expect(dos).toHaveURL(new RegExp(`/ganas/nueva\\?hueco=${mesa!.id}$`));
    await expect(dos.getByText(`Hay mesa: ${LUGAR_DE_PRUEBA}`, { exact: false })).toBeVisible();
    await sinDesborde(dos);
    const comunidad = dos.getByRole('list', { name: 'Tus comunidades' }).locator(`a[href$="/eventos/nuevo?hueco=${mesa!.id}"]`).first();
    await expect(comunidad).toBeVisible();
    await comunidad.click();

    await expect(dos).toHaveURL(new RegExp(`/eventos/nuevo\\?hueco=${mesa!.id}$`));
    await expect(dos.locator('#fecha')).toHaveValue(cuando.fecha);
    await expect(dos.locator('#hora')).toHaveValue('18:30');
    await expect(dos.locator('input[name="lugarId"]')).toHaveValue(lugar!.id);
    await expect(dos.locator('input[name="hueco"]')).toHaveValue(mesa!.id);
    await sinDesborde(dos);
  } finally {
    await dos.context().close();
  }

  // Unas ganas de Uno ya tomaron la mesa (en la base local, como lo deja tomar_hueco).
  const { data: ganas, error: errorGanas } = await base.from('eventos').insert({
    titulo: 'Ajedrez en la mesa de prueba', modalidad: 'presencial', inicia_en: cuando.iso,
    cierra_en: new Date(Date.parse(cuando.iso) - 24 * 3_600_000).toISOString(), minimo: 5, lugar_id: lugar!.id, organizador_id: uno!.id,
  }).select('id').single();
  expect(errorGanas).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  expect((await base.from('huecos_lugar').update({ evento_id: ganas!.id }).eq('id', mesa!.id)).error).toBeNull();

  const tres = await (await browser.newContext({ storageState: sesionDe(TRES) })).newPage();
  try {
    await tres.goto('/inicio');
    const tarjeta = tres.getByRole('region', { name: 'Ideas para esta semana' }).getByRole('listitem').filter({ hasText: NOTA });
    const sumarse = tarjeta.getByRole('link', { name: `Ya hay unas ganas así en ${LUGAR_DE_PRUEBA}` });
    await expect(sumarse).toHaveAttribute('href', `/eventos/${ganas!.id}`);
    await expect(tarjeta.getByRole('link', { name: /^Lo armo/ })).toHaveCount(0);
    await sinDesborde(tres);
  } finally {
    await tres.context().close();
    await base.from('huecos_lugar').update({ activo: false }).eq('id', mesa!.id);
    await base.from('eventos').update({ cancelado: true }).eq('id', ganas!.id);
  }
});
