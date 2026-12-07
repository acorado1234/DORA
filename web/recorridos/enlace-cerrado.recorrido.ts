/**
 * RECORRIDO "EL ENLACE NUNCA CADUCA" (s42-1): unas ganas canceladas no son un callejón.
 *   Sin cuenta: el enlace muestra "Estas ganas ya no están abiertas" con 2 botones y NADA del encuentro
 *   (ni título ni lugar). "Tengo ganas de algo así" → entrar (Tres, perfil completo) → formulario de ganas nuevas.
 *   Con cuenta (Dos, que no iba): la misma tarjeta, y "Ver lo que se está armando" lleva a Inicio.
 *   Uno (organizaba) sigue viendo su detalle. Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { CORREO_TRAE_CODIGO } from '../src/dominio/acceso';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, ultimoCorreoDe, type Persona } from './personas';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });

const TITULO = 'Cancha cancelada de prueba';
const LUGAR = 'Parque cerrado de prueba';

async function entrarConCodigo(pagina: Page, persona: Persona) {
  await pagina.getByLabel('Tu correo').fill(persona.correo);
  await pagina.getByRole('button', { name: /^Mandarme (un código|el enlace)$/ }).click();
  await expect(pagina.getByText('Revisá tu correo')).toBeVisible();
  const correo = await ultimoCorreoDe(persona);
  if (CORREO_TRAE_CODIGO) {
    await pagina.getByLabel('Código').fill(correo.html.match(/>\s*(\d{6})\s*</)![1]);
    await pagina.getByRole('button', { name: 'Entrar', exact: true }).click();
  } else {
    const enlace = [...correo.html.matchAll(/href="([^"]+)"/g)].map(([, url]) => url).find((url) => url.includes('/auth/confirmar?'))!;
    await pagina.goto(enlace.replaceAll('&amp;', '&'));
  }
}

async function veLaTarjetaCerrada(pagina: Page) {
  await expect(pagina.getByRole('heading', { name: 'Estas ganas ya no están abiertas' })).toBeVisible();
  await expect(pagina.getByRole('link', { name: 'Ver lo que se está armando' })).toBeVisible();
  await expect(pagina.getByRole('link', { name: 'Tengo ganas de algo así' })).toBeVisible();
  await expect(pagina.getByText(TITULO)).toHaveCount(0);
  await expect(pagina.getByText(LUGAR)).toHaveCount(0);
}

test('El enlace nunca caduca · unas ganas canceladas llevan a lo siguiente', async ({ browser }) => {
  const [UNO, DOS, TRES] = PERSONAS;
  const base = baseLocal();
  const { data: lugar, error: errorLugar } = await base.from('lugares').insert({
    nombre: LUGAR, tipo: 'municipal', direccion: 'Avenida de prueba 9-90, Zona 1', zona: 'Zona 1', latitud: 14.6349, longitud: -90.5069,
  }).select('id').single();
  expect(errorLugar).toBeNull();
  const { data: uno } = await base.from('perfiles').select('id').eq('nombre', UNO.nombre).single();
  const ahora = Date.now();
  const enHoras = (h: number) => new Date(ahora + h * 3_600_000).toISOString();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: enHoras(72), cierra_en: enHoras(48), minimo: 5,
    lugar_id: lugar!.id, organizador_id: uno!.id, cancelado: true,
  }).select('id').single();
  expect(error).toBeNull();
  const enlace = `/eventos/${ganas!.id}`;

  // Sin cuenta: la tarjeta con 2 botones y nada del encuentro.
  const visita = await (await browser.newContext()).newPage();
  await visita.goto(enlace);
  await veLaTarjetaCerrada(visita);
  await capturar(visita, 'enlace-cerrado-sin-cuenta');
  await sinDesborde(visita);
  await visita.getByRole('link', { name: 'Tengo ganas de algo así' }).click();
  await expect(visita).toHaveURL(/\/entrar\?para=nuevas$/);
  await expect(visita.getByText('Al entrar, seguís directo a armar tus ganas.')).toBeVisible();
  await entrarConCodigo(visita, TRES);
  await expect(visita).toHaveURL(/\/ganas\/nueva$/);
  await capturar(visita, 'enlace-cerrado-ganas-nuevas');
  await sinDesborde(visita);

  // Con cuenta, sin ir: la misma tarjeta; "Ver lo que se está armando" lleva a Inicio.
  const dos = await (await browser.newContext({ storageState: sesionDe(DOS) })).newPage();
  await dos.goto(enlace);
  await veLaTarjetaCerrada(dos);
  await capturar(dos, 'enlace-cerrado-con-cuenta');
  await sinDesborde(dos);
  await dos.getByRole('link', { name: 'Ver lo que se está armando' }).click();
  await expect(dos).toHaveURL(/\/inicio$/);

  // Quien organizaba sigue viendo su detalle.
  const unoPagina = await (await browser.newContext({ storageState: sesionDe(UNO) })).newPage();
  await unoPagina.goto(enlace);
  await expect(unoPagina.getByText(TITULO).first()).toBeVisible();
  await expect(unoPagina.getByRole('heading', { name: 'Estas ganas ya no están abiertas' })).toHaveCount(0);
});
