/**
 * RECORRIDO PARA VOS QUE NUNCA SE ACABA (s50-4): Cuatro vive en una zona sin ganas cerca (Antigua).
 *   En Para vos, unas ganas de la Zona 10 no se mezclan arriba: salen al final en "Ganas de otros lugares",
 *   con la zona y "Faltan N", sin caras ni nombres y sin el lugar exacto. Después, "Por ahora es todo".
 *   "Armalas aquí" lleva a "Tengo ganas de…" y, al elegir comunidad, el formulario arranca con el título
 *   y sin lugar (lo elige quien arma). Sin cuenta no hay "Ganas de otros lugares".
 *   La comunidad, el lugar de la Zona 10, las ganas y la zona de Cuatro se crean en la base local y se borran al final.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, horasDesdeAhora } from './personas';
import { primerNombre } from '../src/dominio/perfiles';

const TITULO = 'Frisbee de prueba en otra zona';
const LUGAR_LEJOS = 'Biblioteca de prueba en Zona 10';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('Para vos que nunca se acaba · ganas de otros lugares con "Armalas aquí" y cierre amable', async ({ browser }) => {
  const [UNO, DOS, TRES, CUATRO] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre, TRES.nombre, CUATRO.nombre]);
  const idDe = (nombre: string) => perfiles!.find((p) => p.nombre === nombre)!.id as string;
  const horas = horasDesdeAhora();
  const { data: lugar, error: e0 } = await base.from('lugares')
    .insert({ nombre: LUGAR_LEJOS, tipo: 'biblioteca', direccion: 'Dirección de prueba, zona 10', zona: 'Zona 10' }).select('id').single();
  expect(e0).toBeNull();
  const slug = `para-vos-inspiracion-${Date.now().toString(36)}`;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug, nombre: 'Frisbee de prueba', tipo: 'abierta', creada_por: idDe(UNO.nombre) }).select('id').single();
  expect(error).toBeNull();
  for (const p of [UNO, DOS, TRES, CUATRO]) {
    await base.from('miembros').upsert({ comunidad_id: comunidad!.id, perfil_id: idDe(p.nombre) }, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true });
  }
  const { data: ganas, error: e2 } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(50), cierra_en: horas(25), minimo: 5, duracion_min: 90,
    lugar_id: lugar!.id, organizador_id: idDe(UNO.nombre), comunidad_id: comunidad!.id,
    proposito: 'Ganas de prueba para inspirar a otra zona.',
  }).select('id').single();
  expect(e2).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of [UNO, DOS]) {
    await base.from('inscripciones').upsert({ evento_id: ganas!.id, perfil_id: idDe(p.nombre) }, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true });
  }
  await base.from('zonas_de_perfil').delete().eq('perfil_id', idDe(CUATRO.nombre));
  expect((await base.from('zonas_de_perfil').insert({ perfil_id: idDe(CUATRO.nombre), zona: 'Antigua' })).error).toBeNull();

  const anonimo = await browser.newContext();
  const cuatro = await browser.newContext({ storageState: sesionDe(CUATRO) });
  try {
    // Con cuenta y zona: las ganas de la Zona 10 van al final, como inspiración, sin nadie y sin el lugar.
    const pagina = await cuatro.newPage();
    await pagina.goto('/');
    await expect(pagina.getByRole('article', { name: `Ganas: ${TITULO}` })).toHaveCount(0);
    const otros = pagina.getByRole('region', { name: 'Ganas de otros lugares' });
    const tarjeta = otros.getByRole('article', { name: `Ganas de otro lugar: ${TITULO}` });
    await tarjeta.scrollIntoViewIfNeeded();
    await expect(tarjeta).toContainText('En Zona 10');
    await expect(tarjeta).toContainText(/Van 2 · Faltan \d/);
    for (const texto of [primerNombre(UNO.nombre), primerNombre(DOS.nombre), LUGAR_LEJOS]) await expect(tarjeta).not.toContainText(texto);
    await expect(otros).toContainText('Por ahora es todo.');
    await sinDesborde(pagina);
    await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, 'para-vos-inspiracion.png') });

    // "Armalas aquí": elegir comunidad y el formulario arranca con el título, sin lugar.
    await tarjeta.getByRole('link', { name: 'Armalas aquí' }).click();
    await expect(pagina).toHaveURL(new RegExp(`/ganas/nueva\\?inspirada=${ganas!.id}`));
    await expect(pagina.getByText(`Armalas aquí: ${TITULO}`)).toBeVisible();
    await pagina.getByRole('list', { name: 'Tus comunidades' }).getByRole('link', { name: /Frisbee de prueba/ }).click();
    await expect(pagina).toHaveURL(new RegExp(`/comunidades/${slug}/eventos/nuevo\\?inspirada=${ganas!.id}`));
    await expect(pagina.getByLabel('Nombre', { exact: true })).toHaveValue(TITULO);
    await expect(pagina.locator('input[name="lugarId"]')).toHaveCount(0);
    await sinDesborde(pagina);
    await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, 'para-vos-inspiracion-armalas.png') });

    // Sin cuenta: no hay zona, así que no hay "Ganas de otros lugares".
    const sinCuenta = await anonimo.newPage();
    await sinCuenta.goto('/');
    await expect(sinCuenta.getByRole('region', { name: 'Ganas de otros lugares' })).toHaveCount(0);
  } finally {
    await base.from('zonas_de_perfil').delete().eq('perfil_id', idDe(CUATRO.nombre));
    await base.from('inscripciones').delete().eq('evento_id', ganas!.id);
    await base.from('eventos').delete().eq('id', ganas!.id);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    await base.from('lugares').delete().eq('id', lugar!.id);
    await anonimo.close();
    await cuatro.close();
  }
});
