/**
 * RECORRIDO "YO LO LLEVO" (s43-2, pantalla): Uno organiza y dice que hace falta un balón. Dos va y toca
 *   "Yo lo llevo"; Tres ve quién lo lleva, sin botón. Dos toca "Ya no lo llevo" y Tres lo puede tomar.
 *   Si Tres dice "Ya no voy", el balón vuelve a quedar libre. Sin cuenta, el enlace público no dice nada
 *   del balón. Captura a 390 px sin desbordes.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, DOS, TRES] = PERSONAS;
const TITULO = 'Fútbol de prueba del jueves';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('Yo lo llevo: una sola persona que va lleva el balón, lo puede soltar y nunca sale en la vista pública', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(72), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of [UNO, DOS, TRES]) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const enlace = `/eventos/${ganas!.id}`;
  const abrir = async (p: Persona) => {
    const pagina = await (await browser.newContext({ storageState: sesionDe(p) })).newPage();
    await pagina.goto(enlace);
    return pagina;
  };

  // Uno dice qué hace falta (con números no se guarda: así no se cuela un teléfono).
  const uno = await abrir(UNO);
  const campo = uno.getByLabel('¿Hace falta algo?', { exact: true });
  const formulario = uno.locator('form').filter({ has: campo });
  await campo.fill('2 balones');
  await formulario.getByRole('button', { name: 'Guardar' }).click();
  await expect(formulario.getByText('Sin números: solo qué hace falta, como "balón".')).toBeVisible();
  await campo.fill('balón');
  await formulario.getByRole('button', { name: 'Guardar' }).click();
  await expect(uno.getByText('Hace falta: balón')).toBeVisible();

  // Dos lo toma; Tres ve quién lo lleva y no tiene botón.
  const dos = await abrir(DOS);
  const bloqueDos = dos.locator('[data-prueba="hace-falta"]');
  await expect(bloqueDos).toContainText('Hace falta: balón');
  await bloqueDos.getByRole('button', { name: 'Yo lo llevo' }).click();
  await expect(bloqueDos).toContainText('Lo llevás vos.');
  await bloqueDos.scrollIntoViewIfNeeded();
  await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'yo-lo-llevo.png'), fullPage: true });
  await sinDesborde(dos);

  const tres = await abrir(TRES);
  const bloqueTres = tres.locator('[data-prueba="hace-falta"]');
  await expect(bloqueTres).toContainText('Lo lleva');
  await expect(bloqueTres.getByRole('button')).toHaveCount(0);

  // Dos lo suelta y Tres lo puede tomar.
  await bloqueDos.getByRole('button', { name: 'Ya no lo llevo' }).click();
  await expect(bloqueDos.getByRole('button', { name: 'Yo lo llevo' })).toBeVisible();
  await tres.reload();
  await bloqueTres.getByRole('button', { name: 'Yo lo llevo' }).click();
  await expect(bloqueTres).toContainText('Lo llevás vos.');

  // Tres dice "Ya no voy": el balón vuelve a quedar libre para quien va.
  expect((await base.from('inscripciones').delete().eq('evento_id', ganas!.id).eq('perfil_id', idDe(TRES))).error).toBeNull();
  await dos.reload();
  await expect(bloqueDos.getByRole('button', { name: 'Yo lo llevo' })).toBeVisible();

  // Sin cuenta, el enlace público no dice nada del balón.
  const anonima = await (await browser.newContext()).newPage();
  await anonima.goto(enlace);
  await expect(anonima.getByText(TITULO).first()).toBeVisible();
  await expect(anonima.getByText(/balón/)).toHaveCount(0);

  for (const pagina of [uno, dos, tres, anonima]) await pagina.context().close();
});
