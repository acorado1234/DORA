/**
 * RECORRIDO PRINCIPAL: el camino completo de 5 personas de prueba, paso a paso y con capturas.
 *   1. Prueba Uno llega nueva y completa su perfil.
 *   2. Crea una comunidad (y su número sale oculto).
 *   3. Cuatro personas se unen y la comunidad nace.
 *   4. Arma un encuentro en persona: queda en revisión, se aprueba y llega a 5.
 * Los pasos dependen del anterior, por eso van en serie.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

test.describe.configure({ mode: 'serial' });

const [UNO, ...OTRAS] = PERSONAS;
let numeroCaptura = 0;
let slugComunidad = '';
let urlEncuentro = '';

/** Guarda una captura de toda la pantalla con un número de orden, para leerlas como historia. */
async function capturar(pagina: Page, nombre: string) {
  numeroCaptura += 1;
  const archivo = `${String(numeroCaptura).padStart(2, '0')}-${nombre}.png`;
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, archivo), fullPage: true });
}

/** Ninguna pantalla se puede salir de lado en un teléfono. */
async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  return contexto.newPage();
}

/** Un día que deje más de 24 h para decidir, en hora de Guatemala (AAAA-MM-DD). */
function diaEnTresDias(): string {
  const dia = new Date(Date.now() + 3 * 24 * 3_600_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(dia);
}

test('1 · una persona nueva completa su perfil y llega a Inicio', async ({ browser }) => {
  const pagina = await abrirComo(browser, UNO);
  await pagina.goto('/bienvenida');
  await pagina.getByLabel('Tu nombre').fill(UNO.nombre);
  await pagina.getByLabel('Tecnología e IA').check();
  await pagina.getByLabel('Deporte').check();
  await pagina.getByLabel(/Tengo 18 años o más/).check();
  await capturar(pagina, 'bienvenida');
  await sinDesborde(pagina);
  await pagina.getByRole('button', { name: 'Entrar a DORA' }).click();
  await expect(pagina).toHaveURL(/\/inicio$/);
  await capturar(pagina, 'inicio');
  await sinDesborde(pagina);
  await pagina.context().close();
});

test('2 · crea una comunidad y su número sale oculto', async ({ browser }) => {
  const pagina = await abrirComo(browser, UNO);
  await pagina.goto('/comunidades/nueva');
  await pagina.getByLabel('Nombre', { exact: true }).fill('Ajedrez de prueba');
  await pagina.getByLabel('¿De qué se trata?').selectOption({ label: 'Deporte' });
  await pagina.getByLabel(/Contá en una frase/).fill('Partidas los sábados. Info al 5555-1234');
  await expect(pagina.getByText('Ese número no se va a ver')).toBeVisible();
  await capturar(pagina, 'crear-comunidad-con-aviso');
  await pagina.getByRole('button', { name: 'Crear comunidad' }).click();
  await pagina.waitForURL((u) => /^\/comunidades\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith('/nueva'));
  slugComunidad = new URL(pagina.url()).pathname.split('/').pop()!;
  await expect(pagina.getByText('[número oculto]')).toBeVisible();
  await expect(pagina.getByText('5555-1234')).toHaveCount(0);
  await capturar(pagina, 'sala-de-espera');
  await sinDesborde(pagina);
  await pagina.context().close();
});

test('3 · cuatro personas se unen y la comunidad nace', async ({ browser }) => {
  for (const persona of OTRAS) {
    const pagina = await abrirComo(browser, persona);
    await pagina.goto(`/comunidades/${slugComunidad}`);
    await pagina.getByRole('button', { name: 'Unirme' }).click();
    await expect(pagina.getByRole('button', { name: 'Salir' })).toBeVisible();
    if (persona === OTRAS.at(-1)) await capturar(pagina, `se-une-${persona.numero}`);
    await pagina.context().close();
  }
  const pagina = await abrirComo(browser, UNO);
  await pagina.goto(`/comunidades/${slugComunidad}`);
  await expect(pagina.getByText('Ajedrez de prueba nació')).toBeVisible();
  await capturar(pagina, 'nacio');
  await pagina.getByRole('button', { name: 'Entrar', exact: true }).click();
  await capturar(pagina, 'comunidad-nacida');
  await sinDesborde(pagina);
  await pagina.context().close();
});

test('4 · arma un encuentro en persona, se revisa y llega a 5', async ({ browser }) => {
  const pagina = await abrirComo(browser, UNO);
  await pagina.goto(`/comunidades/${slugComunidad}/eventos/nuevo`);
  await pagina.getByLabel('Nombre', { exact: true }).fill('Partida del sábado');
  await pagina.getByLabel('En persona').check();
  await pagina.getByLabel('Lugar', { exact: true }).selectOption({ label: `${LUGAR_DE_PRUEBA} · Zona 1` });
  await pagina.getByLabel('¿Por qué y para quién es?').fill('Jugar en grupo, para quienes están empezando.');
  await pagina.getByLabel('Día', { exact: true }).fill(diaEnTresDias());
  await pagina.getByLabel('Hora', { exact: true }).fill('10:00');
  await capturar(pagina, 'armar-encuentro');
  await sinDesborde(pagina);
  await pagina.getByRole('button', { name: 'Armar el encuentro' }).click();
  await expect(pagina).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  urlEncuentro = new URL(pagina.url()).pathname;
  await expect(pagina.getByText('En revisión')).toBeVisible();
  await capturar(pagina, 'encuentro-en-revision');

  // Una persona de DORA lo revisa (aquí, directo en la base local).
  const id = urlEncuentro.split('/').pop()!;
  const { error } = await baseLocal().from('eventos').update({ revision: 'aprobada' }).eq('id', id);
  expect(error).toBeNull();

  for (const persona of PERSONAS) {
    const p = persona === UNO ? pagina : await abrirComo(browser, persona);
    await p.goto(urlEncuentro);
    await p.getByRole('button', { name: 'Voy' }).click();
    await expect(p.getByRole('button', { name: 'Ya no voy' })).toBeVisible();
    if (persona !== UNO) await p.context().close();
  }
  await pagina.reload();
  await expect(pagina.getByText('Se hace')).toBeVisible();
  await capturar(pagina, 'encuentro-se-hace');
  await sinDesborde(pagina);
});
