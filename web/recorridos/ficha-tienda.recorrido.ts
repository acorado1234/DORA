/**
 * RECORRIDO "FICHA DE TIENDA" (s49-3): lo que piden App Store y Google Play.
 *   /soporte abre sin sesión a 390 px, sin desbordes, con el correo de contacto; /privacidad y /condiciones enlazan a ella.
 *   Las capturas de la ficha salen solas: 5 pantallas (Cerca, unas ganas, Se armó, Mi semana, una comunidad)
 *   en los dos tamaños fijos de las tiendas, en recorridos/capturas-tienda/ (GitHub las sube como "capturas-tienda").
 * Corre después de dora.recorrido.ts: usa a Prueba Uno y las ganas y comunidades de prueba que ya quedaron.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PERSONAS, baseLocal, sesionDe } from './personas';

const [UNO] = PERSONAS;
const CARPETA_TIENDA = path.join(__dirname, 'capturas-tienda');
/** El mismo correo de CONTACTO en componentes/legal/PaginaLegal.tsx (ese archivo trae estilos y no se importa aquí). */
const CONTACTO = 'adriancorado957@gmail.com';

/** Tamaños que piden las tiendas, en píxeles reales: pantalla en puntos × densidad 3. */
const TAMANOS = [
  { nombre: 'iphone', ancho: 430, alto: 932 },  // 1290 × 2796
  { nombre: 'android', ancho: 360, alto: 640 }, // 1080 × 1920
] as const;
const DENSIDAD = 3;

async function sinDesborde(pagina: Page, ancho: number) {
  const anchoReal = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(anchoReal, 'la pantalla se desborda de lado').toBeLessThanOrEqual(ancho);
}

/** Ancho y alto de un PNG, leídos de su encabezado. */
function medidasDePng(archivo: string) {
  const datos = readFileSync(archivo);
  return { ancho: datos.readUInt32BE(16), alto: datos.readUInt32BE(20) };
}

/** Ganas futuras y visibles, con cuántos lugares ya se tomaron. */
async function ganasDePrueba() {
  const base = baseLocal();
  const { data: eventos } = await base.from('eventos').select('id, minimo, maximo')
    .eq('cancelado', false).in('revision', ['no_requiere', 'aprobada'])
    .gt('cierra_en', new Date().toISOString()).order('inicia_en').limit(60);
  const ids = (eventos ?? []).map((e) => e.id);
  const { data: inscripciones } = await base.from('inscripciones').select('evento_id, cupos').in('evento_id', ids);
  const tomados = (id: string) => (inscripciones ?? []).filter((i) => i.evento_id === id).reduce((suma, i) => suma + i.cupos, 0);
  return (eventos ?? []).map((e) => ({ ruta: `/eventos/${e.id}`, armadas: tomados(e.id) >= e.minimo, llenas: e.maximo !== null && tomados(e.id) >= e.maximo }));
}

/** La primera ruta que Uno puede abrir y que muestra el estado buscado. */
async function primeraQueMuestra(pagina: Page, rutas: string[], estado: RegExp): Promise<string> {
  for (const ruta of rutas) {
    await pagina.goto(ruta);
    await pagina.waitForLoadState('networkidle');
    // La página llega por partes (Suspense): se espera un rato a que aparezca el estado.
    const muestra = await pagina.getByText(estado).first().waitFor({ timeout: 4_000 }).then(() => true, () => false);
    if (muestra) return ruta;
  }
  throw new Error(`Ninguna de las ${rutas.length} ganas de prueba muestra ${estado}`);
}

async function telefono(browser: Browser, ancho: number, alto: number): Promise<Page> {
  const contexto = await browser.newContext({
    viewport: { width: ancho, height: alto }, deviceScaleFactor: DENSIDAD, isMobile: true, hasTouch: true,
    locale: 'es-GT', timezoneId: 'America/Guatemala', storageState: sesionDe(UNO),
  });
  return contexto.newPage();
}

test('/soporte abre sin sesión, trae el correo y las páginas legales enlazan a ella', async ({ page }) => {
  await page.goto('/soporte');
  await expect(page.getByRole('heading', { name: 'Soporte', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: CONTACTO }).first()).toHaveAttribute('href', `mailto:${CONTACTO}`);
  await expect(page.getByRole('heading', { name: '¿Cómo borro mi cuenta?' })).toBeVisible();
  await sinDesborde(page, 390);
  await page.screenshot({ path: path.join(__dirname, 'capturas', 'soporte.png'), fullPage: true });
  for (const legal of ['/privacidad', '/condiciones']) {
    await page.goto(legal);
    await expect(page.getByRole('navigation', { name: 'Información legal' }).getByRole('link', { name: 'Soporte' })).toHaveAttribute('href', '/soporte');
  }
});

test('Las capturas de la ficha salen en los tamaños exactos de las tiendas', async ({ browser }) => {
  test.setTimeout(180_000);
  mkdirSync(CARPETA_TIENDA, { recursive: true });
  const ganas = await ganasDePrueba();
  const { data: comunidad } = await baseLocal().from('comunidades').select('slug').eq('tipo', 'abierta').limit(1).single();
  expect(comunidad, 'no hay comunidad de prueba').not.toBeNull();

  const buscador = await telefono(browser, 390, 844);
  const rutaGanas = await primeraQueMuestra(buscador, ganas.filter((g) => !g.armadas).map((g) => g.ruta), /^Faltan? \d/);
  const rutaArmada = await primeraQueMuestra(buscador, ganas.filter((g) => g.armadas && !g.llenas).map((g) => g.ruta), /^Se armó$/);
  await buscador.context().close();

  const pantallas = [
    { nombre: '1-cerca', ruta: '/inicio' },
    { nombre: '2-ganas', ruta: rutaGanas },
    { nombre: '3-se-armo', ruta: rutaArmada },
    { nombre: '4-mi-semana', ruta: '/semana' },
    { nombre: '5-comunidad', ruta: `/comunidades/${comunidad!.slug}` },
  ];
  for (const tamano of TAMANOS) {
    const pagina = await telefono(browser, tamano.ancho, tamano.alto);
    for (const pantalla of pantallas) {
      await pagina.goto(pantalla.ruta);
      await pagina.waitForLoadState('networkidle');
      await sinDesborde(pagina, tamano.ancho);
      const archivo = path.join(CARPETA_TIENDA, `${tamano.nombre}-${pantalla.nombre}.png`);
      await pagina.screenshot({ path: archivo });
      expect(medidasDePng(archivo), archivo).toEqual({ ancho: tamano.ancho * DENSIDAD, alto: tamano.alto * DENSIDAD });
    }
    await pagina.context().close();
  }
});
