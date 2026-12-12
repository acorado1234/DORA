/**
 * RECORRIDO FOTO DE PERFIL (s50-3): poner tu foto y verla en las caras.
 *   Tres pone su foto en /perfil ("Que te reconozcan cuando llegués"). Dos y Tres van a unas ganas de prueba:
 *   Dos ve la foto de Tres en "Quiénes van" del encuentro y en "Quiénes están" de la comunidad; las demás caras, con iniciales.
 *   Tres quita su foto y vuelve a sus iniciales.
 *   La comunidad, las ganas y la foto de prueba se crean en la base local y se borran al final.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas y su lugar del catálogo.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, horasDesdeAhora } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const TITULO = 'Caminata de prueba con caras';
const FOTO = path.join(__dirname, 'foto-de-prueba.jpg');

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

async function capturar(pagina: Page, nombre: string) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`) });
}

test('Foto de perfil · se pone en 1 minuto y sale en las caras; al quitarla vuelven las iniciales', async ({ browser }) => {
  const [UNO, DOS, TRES] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre, TRES.nombre]);
  const idDe = (nombre: string) => perfiles!.find((p) => p.nombre === nombre)!.id as string;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const horas = horasDesdeAhora();
  const slug = `caras-${Date.now().toString(36)}`;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug, nombre: 'Caminatas de prueba', tipo: 'abierta', creada_por: idDe(UNO.nombre) }).select('id').single();
  expect(error).toBeNull();
  for (const p of [UNO, DOS, TRES]) {
    await base.from('miembros').upsert({ comunidad_id: comunidad!.id, perfil_id: idDe(p.nombre) }, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true });
  }
  const { data: ganas, error: e2 } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(50), cierra_en: horas(25), minimo: 5, duracion_min: 120,
    lugar_id: lugar!.id, organizador_id: idDe(UNO.nombre), comunidad_id: comunidad!.id,
  }).select('id').single();
  expect(e2).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of [UNO, TRES, DOS]) {
    await base.from('inscripciones').upsert({ evento_id: ganas!.id, perfil_id: idDe(p.nombre) }, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true });
  }

  const tres = await browser.newContext({ storageState: sesionDe(TRES) });
  const dos = await browser.newContext({ storageState: sesionDe(DOS) });
  try {
    // Tres pone su foto desde su perfil.
    const perfil = await tres.newPage();
    await perfil.goto('/perfil');
    const tarjeta = perfil.locator('section[aria-labelledby="titulo-tarjeta"]');
    await expect(tarjeta.getByText('Que te reconozcan cuando llegués.', { exact: false })).toBeVisible();
    await tarjeta.locator('input[type="file"]').setInputFiles(FOTO);
    await expect(tarjeta.getByRole('list', { name: 'Tus fotos' }).locator('img')).toHaveCount(1, { timeout: 30_000 });
    await sinDesborde(perfil);
    await capturar(perfil, 'foto-de-perfil-puesta');

    // Dos (va a las mismas ganas) ve la foto de Tres en "Quiénes van".
    const encuentro = await dos.newPage();
    await encuentro.goto(`/eventos/${ganas!.id}`);
    const quienesVan = encuentro.getByRole('list', { name: 'Quiénes van' });
    await expect(quienesVan.locator('img')).toHaveCount(1);
    await expect(quienesVan.getByRole('link')).toHaveCount(3);
    await sinDesborde(encuentro);
    await capturar(encuentro, 'foto-de-perfil-quienes-van');

    // Y en "Quiénes están" de la comunidad.
    await encuentro.goto(`/comunidades/${slug}`);
    const quienesEstan = encuentro.getByRole('list', { name: 'Quiénes están' });
    await expect(quienesEstan.getByRole('link')).toHaveCount(3);
    await expect(quienesEstan.locator('img')).toHaveCount(1);
    await sinDesborde(encuentro);
    await capturar(encuentro, 'foto-de-perfil-quienes-estan');

    // Tres quita su foto: vuelve a sus iniciales.
    await perfil.getByRole('button', { name: 'Quitar tu foto 1' }).click();
    await expect(tarjeta.getByRole('list', { name: 'Tus fotos' })).toHaveCount(0, { timeout: 30_000 });
    await encuentro.goto(`/eventos/${ganas!.id}`);
    await expect(encuentro.getByRole('list', { name: 'Quiénes van' }).locator('img')).toHaveCount(0);
  } finally {
    const { data: fotos } = await base.from('perfil_fotos').select('ruta').eq('perfil_id', idDe(TRES.nombre));
    if (fotos?.length) await base.storage.from('perfiles').remove(fotos.map((f) => f.ruta));
    await base.from('perfil_fotos').delete().eq('perfil_id', idDe(TRES.nombre));
    await base.from('inscripciones').delete().eq('evento_id', ganas!.id);
    await base.from('eventos').delete().eq('id', ganas!.id);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    await tres.close();
    await dos.close();
  }
});
