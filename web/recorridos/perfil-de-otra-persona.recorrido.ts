/**
 * RECORRIDO PERFIL DE OTRA PERSONA (s26-2, parte 2): Dos (18+) abre /personas/<Uno> y ve su nombre y sus salidas.
 *   También llega tocando la cara de Uno en "Quiénes están" de una comunidad de las dos; su propia cara ("Vos") lleva a /perfil.
 *   Su propio id la lleva a /perfil; un id que no existe da la página de "no encontrado"; sin sesión, a /entrar.
 *   La salida de prueba se crea en la base local y se borra al final, así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 *   La celebración "<comunidad> nació" se marca como vista antes de entrar: si no, tapa las caras según el orden de los datos.
 */
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { primerNombre } from '../src/dominio/perfiles';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

/** Deja la celebración de nacimiento de esa comunidad como ya vista en este navegador (misma clave que useVistaUnaVez). */
async function celebracionYaVista(contexto: BrowserContext, comunidadId: string) {
  await contexto.addInitScript((clave) => window.localStorage.setItem(clave, '1'), `dora-nacio-visto-${comunidadId}`);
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
    await expect(dos.getByRole('heading', { name: primerNombre(UNO.nombre), exact: true })).toBeVisible();
    await expect(dos.getByText(UNO.nombre)).toHaveCount(0); // nunca el nombre completo de otra persona
    const seccion = dos.getByRole('region', { name: 'Salidas' });
    await expect(seccion.getByText(TITULO)).toBeVisible();
    await expect(seccion.getByText('14 nov 2026 · 0 fotos')).toBeVisible();
    await expect(seccion.getByLabel('Subí lo que ya hiciste')).toHaveCount(0);
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'perfil-otra-persona.png'), fullPage: true });
    await sinDesborde(dos);

    const { data: deUno } = await base.from('miembros').select('comunidad_id').eq('perfil_id', idDe(UNO.nombre));
    const { data: compartida } = await base.from('miembros').select('comunidad_id, comunidades(slug)').eq('perfil_id', idDe(DOS.nombre))
      .in('comunidad_id', deUno!.map((m) => m.comunidad_id)).limit(1).single();
    const slug = (compartida!.comunidades as unknown as { slug: string }).slug;
    await celebracionYaVista(contexto, compartida!.comunidad_id as string);
    await dos.goto(`/comunidades/${slug}`);
    const caras = dos.getByRole('list', { name: 'Quiénes están' });
    await caras.locator(`a[href="/personas/${idDe(UNO.nombre)}"]`).click();
    await expect(dos).toHaveURL(new RegExp(`/personas/${idDe(UNO.nombre)}$`));
    await expect(dos.getByRole('heading', { name: primerNombre(UNO.nombre), exact: true })).toBeVisible();
    await dos.goto(`/comunidades/${slug}`);
    await sinDesborde(dos);
    await dos.getByRole('list', { name: 'Quiénes están' }).getByRole('link', { name: 'Tu perfil' }).click();
    await expect(dos).toHaveURL(/\/perfil$/);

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
