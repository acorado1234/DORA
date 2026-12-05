/**
 * RECORRIDO INVITAR A SUBIR SALIDAS (s26-3): una persona de prueba con 0 salidas ve en Mi semana y en su perfil
 *   la tarjeta "Tu perfil se ve mejor con lo que ya hiciste". "Subir mis salidas" lleva a Mis salidas del perfil.
 *   "Ahora no" la cierra y no vuelve esa semana (ni en Mi semana ni en el perfil); con la fecha de cierre de
 *   la semana pasada (simulada en el teléfono) vuelve a salir. Con 1 salida ya no sale.
 *   Corre después de dora.recorrido.ts (orden alfabético) y antes de mis-salidas: Uno todavía no subió nada.
 *   La salida de prueba se borra al final (base local).
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';

const TITULO = 'Tu perfil se ve mejor con lo que ya hiciste';
const OCHO_DIAS_MS = 8 * 86_400_000;

/** La tarjeta visible; getByRole no ve la página anterior que Next deja oculta al navegar. */
const tarjetaDe = (pagina: Page) => pagina.getByRole('region', { name: 'Subí lo que ya hiciste' });

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('Invitar a subir salidas · sale con 0, se cierra por la semana y no sale con 1', async ({ browser }) => {
  const base = baseLocal();
  const elegida = [];
  for (const p of PERSONAS) {
    const { data: perfil } = await base.from('perfiles').select('id').eq('nombre', p.nombre).single();
    const { count } = await base.from('salidas').select('id', { count: 'exact', head: true }).eq('perfil_id', perfil!.id);
    if (count === 0) { elegida.push({ persona: p, id: perfil!.id as string }); break; }
  }
  expect(elegida.length, 'hace falta una persona de prueba sin salidas').toBe(1);
  const [{ persona, id }] = elegida;
  const clave = `dora:invitar-salidas-cerrada:${id}`;

  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  const pagina = await contexto.newPage();
  let salidaDePrueba: string | null = null;
  try {
    await pagina.goto('/semana');
    const tarjeta = tarjetaDe(pagina);
    await expect(tarjeta.getByText(TITULO)).toBeVisible();
    await tarjeta.scrollIntoViewIfNeeded();
    await sinDesborde(pagina);
    await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, 'invitar-salidas-semana.png') });

    await tarjeta.getByRole('link', { name: 'Subir mis salidas' }).click();
    await expect(pagina).toHaveURL(/\/perfil#salidas-titulo$/);
    await expect(pagina.getByRole('region', { name: 'Mis salidas' })).toBeVisible();
    await expect(tarjetaDe(pagina).getByText(TITULO)).toBeVisible();
    await sinDesborde(pagina);

    await tarjetaDe(pagina).getByRole('button', { name: 'Ahora no' }).click();
    await expect(tarjetaDe(pagina)).toHaveCount(0);
    await pagina.reload();
    await expect(pagina.getByRole('region', { name: 'Mis salidas' })).toBeVisible();
    await expect(tarjetaDe(pagina)).toHaveCount(0);
    await pagina.goto('/semana');
    await expect(pagina.getByRole('heading', { name: 'Mi semana' })).toBeVisible();
    await expect(tarjetaDe(pagina)).toHaveCount(0);

    await pagina.evaluate(([k, fecha]) => window.localStorage.setItem(k, fecha), [clave, new Date(Date.now() - OCHO_DIAS_MS).toISOString()]);
    await pagina.reload();
    await expect(tarjetaDe(pagina).getByText(TITULO)).toBeVisible();

    const { data: salida, error } = await base.from('salidas').insert({ perfil_id: id, titulo: 'Prueba invitar' }).select('id').single();
    expect(error).toBeNull();
    salidaDePrueba = salida!.id as string;
    await pagina.evaluate((k) => window.localStorage.removeItem(k), clave);
    await pagina.reload();
    await expect(pagina.getByRole('heading', { name: 'Mi semana' })).toBeVisible();
    await expect(tarjetaDe(pagina)).toHaveCount(0);
  } finally {
    if (salidaDePrueba) await base.from('salidas').delete().eq('id', salidaDePrueba);
    await contexto.close();
  }
});
