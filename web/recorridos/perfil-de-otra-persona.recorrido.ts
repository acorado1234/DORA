/**
 * RECORRIDO PERFIL DE OTRA PERSONA (s26-2, parte 2): Dos (18+) abre /personas/<Uno> y ve su nombre y sus salidas.
 *   Su propio id la lleva a /perfil; un id que no existe da la página de "no encontrado"; sin sesión, a /entrar.
 *   La salida de prueba se crea en la base local y se borra al final, así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const TITULO = 'Caminata al Cerro de la Cruz (prueba)';

test('Perfil de otra persona · Dos ve las salidas de Uno; sin sesión no', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre]);
  const idDe = (nombre: string) => perfiles!.find((p) => p.nombre === nombre)!.id as string;
  const { data: salida } = await base.from('salidas')
    .insert({ perfil_id: idDe(UNO.nombre), titulo: TITULO, fecha: '2026-11-14' }).select('id').single();

  const contexto = await browser.newContext({ storageState: sesionDe(DOS) });
  const dos = await contexto.newPage();
  const anonimo = await (await browser.newContext()).newPage();
  try {
    await dos.goto(`/personas/${idDe(UNO.nombre)}`);
    await expect(dos.getByRole('heading', { name: UNO.nombre })).toBeVisible();
    const seccion = dos.getByRole('region', { name: 'Salidas' });
    await expect(seccion.getByText(TITULO)).toBeVisible();
    await expect(seccion.getByText('14 nov 2026 · 0 fotos')).toBeVisible();
    await expect(seccion.getByLabel('Subí lo que ya hiciste')).toHaveCount(0);
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'perfil-otra-persona.png'), fullPage: true });
    await sinDesborde(dos);

    await dos.goto(`/personas/${idDe(DOS.nombre)}`);
    await expect(dos).toHaveURL(/\/perfil$/);

    await dos.goto('/personas/no-es-un-id');
    await expect(dos.getByRole('link', { name: 'Ir a Inicio' })).toBeVisible();

    await anonimo.goto(`/personas/${idDe(UNO.nombre)}`);
    await expect(anonimo).toHaveURL(/\/entrar/);
    await expect(anonimo.getByText(TITULO)).toHaveCount(0);
  } finally {
    await base.from('salidas').delete().eq('id', salida!.id);
    await contexto.close();
    await anonimo.context().close();
  }
});
