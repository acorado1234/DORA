/**
 * RECORRIDO "AVISAME CUANDO SE ARME" (s24-2). Corre después de dora.recorrido.ts (usa sus perfiles). Simula el permiso de avisos "default" de un teléfono real. En el CI, la clave pública de prueba se genera al vuelo (revisar.yml).
 *   Dos dice "Yo también" en unas ganas y aparece "Avisame cuando se arme"; "Ahora no" lo esconde y al recargar no vuelve ese día.
 *   En un iPhone sin instalar se invita a instalar y no hay botón de aviso. Capturas a 390 px sin desbordes.
 *   Sin la clave el renglón no aparece: eso lo prueba dominio (queOfrecerDeAviso).
 */
import { devices, expect, test, type Browser, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, DOS, TRES] = PERSONAS;
const TITULO = 'Caminata de prueba para el aviso';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });
const renglon = (pagina: Page) => pagina.getByRole('region', { name: 'Te avisamos' });

/** Ganas presenciales de Uno, aprobadas, con Tres ya apuntada. Devuelve el enlace. */
async function crearGanas(): Promise<string> {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(71), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  const fila = { evento_id: ganas!.id, perfil_id: idDe(TRES) };
  expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  return `/eventos/${ganas!.id}`;
}

async function abrir(browser: Browser, p: Persona, enlace: string, telefono = devices['Pixel 5']): Promise<Page> {
  const contexto = await browser.newContext({ ...telefono, viewport: { width: 390, height: 844 }, storageState: sesionDe(p) });
  // Chromium sin ventana responde siempre "denied"; un teléfono real arranca en "default" (todavía no preguntó).
  await contexto.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'default' });
  });
  const pagina = await contexto.newPage();
  await pagina.goto(enlace);
  return pagina;
}

test('Después de "Yo también" aparece "Avisame cuando se arme"; "Ahora no" lo esconde el resto del día', async ({ browser }) => {
  const enlace = await crearGanas();
  const dos = await abrir(browser, DOS, enlace);
  await expect(renglon(dos)).toHaveCount(0);
  await dos.getByRole('button', { name: 'Yo también' }).click();
  await expect(renglon(dos)).toHaveAttribute('data-aviso', 'avisar');
  await expect(renglon(dos).getByRole('button', { name: 'Avisame cuando se arme' })).toBeVisible();
  await renglon(dos).scrollIntoViewIfNeeded();
  await capturar(dos, 'avisame-cuando-se-arme');
  await sinDesborde(dos);

  await renglon(dos).getByRole('button', { name: 'Ahora no' }).click();
  await expect(renglon(dos)).toHaveCount(0);
  await dos.reload();
  await expect(dos.getByText(TITULO).first()).toBeVisible();
  await expect(renglon(dos)).toHaveCount(0);
  await dos.context().close();

  const tres = await abrir(browser, TRES, enlace, devices['iPhone 13']);
  await expect(renglon(tres)).toHaveAttribute('data-aviso', 'instalar');
  await expect(renglon(tres)).toContainText('Instalá DORA y te avisamos cuando se arme.');
  await expect(renglon(tres).getByRole('button', { name: 'Avisame cuando se arme' })).toHaveCount(0);
  await renglon(tres).scrollIntoViewIfNeeded();
  await capturar(tres, 'avisame-iphone-instalar');
  await sinDesborde(tres);
  await tres.context().close();
});
