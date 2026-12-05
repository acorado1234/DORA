/**
 * RECORRIDO PERFIL DE OTRA PERSONA (s26-2, parte 2): Dos (18+) abre /personas/<Uno> y ve su nombre y sus salidas.
 *   También llega tocando la cara de Uno en "Quiénes están" de una comunidad de las dos; su propia cara ("Vos") lleva a /perfil.
 *   Su propio id la lleva a /perfil; un id que no existe da la página de "no encontrado"; sin sesión, a /entrar.
 *   La salida de prueba se crea en la base local y se borra al final, así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { primerNombre } from '../src/dominio/perfiles';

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
    await expect(dos.getByRole('heading', { name: primerNombre(UNO.nombre), exact: true })).toBeVisible();
    await expect(dos.getByText(UNO.nombre)).toHaveCount(0); // nunca el nombre completo de otra persona
    const seccion = dos.getByRole('region', { name: 'Salidas' });
    await expect(seccion.getByText(TITULO)).toBeVisible();
    await expect(seccion.getByText('14 nov 2026 · 0 fotos')).toBeVisible();
    await expect(seccion.getByLabel('Subí lo que ya hiciste')).toHaveCount(0);
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'perfil-otra-persona.png'), fullPage: true });
    await sinDesborde(dos);

    const slug = await comunidadDondeSeVeUno(base, idDe(UNO.nombre), idDe(DOS.nombre));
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

/** Una comunidad de Uno y Dos donde la cara de Uno sí sale: la página solo pinta los primeros 24 miembros (miembrosDe). */
async function comunidadDondeSeVeUno(base: ReturnType<typeof baseLocal>, unoId: string, dosId: string): Promise<string> {
  const { data: deUno } = await base.from('miembros').select('comunidad_id, unido').eq('perfil_id', unoId);
  const { data: deDos } = await base.from('miembros').select('comunidad_id').eq('perfil_id', dosId);
  const deDosIds = new Set(deDos!.map((m) => m.comunidad_id));
  for (const m of deUno!.filter((f) => deDosIds.has(f.comunidad_id))) {
    const { count } = await base.from('miembros').select('perfil_id', { count: 'exact', head: true })
      .eq('comunidad_id', m.comunidad_id).lt('unido', m.unido);
    if ((count ?? 0) >= 24) continue;
    const { data } = await base.from('comunidades').select('slug').eq('id', m.comunidad_id).single();
    return data!.slug as string;
  }
  throw new Error('Uno y Dos no comparten una comunidad donde la cara de Uno se vea');
}
