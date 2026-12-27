/**
 * RECORRIDO "SIN INTERNET": lo que ve una persona cuando se le cae la red con DORA abierta.
 *   Abre DORA con red (el service worker de public/sw.js se instala y guarda /sin-internet),
 *   se queda sin internet y abre otra página: ve "Sin internet" con "Intentar de nuevo", sin desbordes,
 *   en vez del error del navegador. Vuelve la red, toca "Intentar de nuevo" y sigue en la página que quería.
 * No usa sesión ni base: corre solo, en cualquier orden.
 */
import { expect, test } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';

test('Sin internet · DORA muestra su propia página y al volver la red se sigue donde estaba', async ({ page, context }) => {
  await page.goto('/soporte');
  // El service worker se instala solo (componentes/instalable/RegistrarServiceWorker.tsx) y toma la página.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((listo) => navigator.serviceWorker.addEventListener('controllerchange', listo, { once: true }));
    }
  });

  await context.setOffline(true);
  await page.goto('/privacidad');
  await expect(page.getByRole('heading', { name: 'Sin internet' })).toBeVisible();
  await expect(page.getByText('Cuando vuelva, seguís donde estabas.')).toBeVisible();
  const reintentar = page.getByRole('button', { name: 'Intentar de nuevo' });
  await expect(reintentar).toBeVisible();
  expect((await reintentar.boundingBox())?.height ?? 0, 'el botón tiene que medir 44 px o más').toBeGreaterThanOrEqual(44);
  await sinDesborde(page);
  await capturarPantalla(page, 'sin-internet');

  await context.setOffline(false);
  await reintentar.click();
  await expect(page).toHaveURL(/\/privacidad$/);
  await expect(page.getByRole('heading', { name: 'Política de privacidad' })).toBeVisible();
});
