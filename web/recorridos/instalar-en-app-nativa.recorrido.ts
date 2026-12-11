/**
 * RECORRIDO "APP NATIVA" (s49-2): dentro de la app de Android (Capacitor) DORA ya está instalada,
 * así que no se invita a instalar. Corre después de dora.recorrido.ts (usa a Prueba Uno, que ya tiene comunidad).
 *   En Chrome de Android, cuando el navegador ofrece instalar, Mi semana muestra "Instalar" (como hoy).
 *   Con window.Capacitor simulado como nativo y la misma oferta, ni Mi semana ni Cerca muestran la invitación.
 *   Capturas a 390 px sin desbordes.
 */
import { devices, expect, test, type Browser, type Page } from '@playwright/test';
import path from 'node:path';
import { CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';

const [UNO] = PERSONAS;

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });

const invitacion = (pagina: Page) => pagina.getByRole('region', { name: 'Instalar DORA' });

/** Uno en un teléfono Android; si `nativa`, como si abriera DORA desde la app de la tienda. */
async function unoEnAndroid(browser: Browser, nativa: boolean): Promise<Page> {
  const contexto = await browser.newContext({ ...devices['Pixel 5'], viewport: { width: 390, height: 844 }, storageState: sesionDe(UNO) });
  if (nativa) {
    await contexto.addInitScript(() => {
      (window as unknown as { Capacitor: unknown }).Capacitor = { isNativePlatform: () => true };
    });
  }
  return contexto.newPage();
}

/** Abre la página y hace como Chrome cuando ofrece instalar (beforeinstallprompt). */
async function abrirConOferta(pagina: Page, ruta: string) {
  await pagina.goto(ruta);
  await pagina.waitForLoadState('networkidle');
  await pagina.evaluate(() => {
    const oferta = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    });
    window.dispatchEvent(oferta);
  });
}

test('En Chrome de Android, Mi semana invita a instalar como siempre', async ({ browser }) => {
  const pagina = await unoEnAndroid(browser, false);
  await abrirConOferta(pagina, '/semana');
  await expect(invitacion(pagina)).toHaveAttribute('data-instalar', 'boton');
  await pagina.context().close();
});

test('En la app de Android, ni Mi semana ni Cerca invitan a instalar', async ({ browser }) => {
  const pagina = await unoEnAndroid(browser, true);
  await abrirConOferta(pagina, '/semana');
  await expect(pagina.getByRole('heading', { name: 'Mi semana' })).toBeVisible();
  await expect(invitacion(pagina)).toHaveCount(0);
  await capturar(pagina, 'app-nativa-semana');
  await sinDesborde(pagina);

  await abrirConOferta(pagina, '/inicio');
  await expect(pagina.getByRole('heading', { name: 'Cerca' })).toBeVisible();
  await expect(invitacion(pagina)).toHaveCount(0);
  await capturar(pagina, 'app-nativa-cerca');
  await sinDesborde(pagina);
  await pagina.context().close();
});
