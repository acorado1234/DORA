/**
 * CAPTURAS: cómo se toman las fotos de los recorridos, igual para todos.
 *
 * Se guardan al tamaño en que se miran (390 px de ancho, `scale: 'css'`). El teléfono simulado
 * tiene densidad 3: a tamaño real cada foto pesaba unos 3.5 MB y una corrida, 776 MB.
 * Las de las tiendas necesitan su medida exacta y las toma `ficha-tienda.recorrido.ts`.
 */
import { expect, type Page } from '@playwright/test';
import path from 'node:path';

export const CARPETA_CAPTURAS = path.join(__dirname, 'capturas');

async function guardar(pagina: Page, nombre: string, fullPage: boolean) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage, scale: 'css' });
}

/** Foto de la página entera, de arriba abajo. */
export async function capturar(pagina: Page, nombre: string) {
  await guardar(pagina, nombre, true);
}

/** Foto solo de lo que se ve sin deslizar. */
export async function capturarPantalla(pagina: Page, nombre: string) {
  await guardar(pagina, nombre, false);
}

/** Ninguna pantalla se puede salir de lado en un teléfono. */
export async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}
