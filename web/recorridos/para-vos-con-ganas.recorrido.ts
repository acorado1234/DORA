/**
 * RECORRIDO PARA VOS CON GANAS (s50-1): las ganas abiertas salen en "Para vos", mezcladas con las publicaciones.
 *   Sin cuenta: la tarjeta de las ganas (de una comunidad ya nacida) dice qué, cuándo y "Van 2 · Faltan N", sin ninguna cara ni nombre;
 *   "Yo también" abre la vista previa de esas ganas, y desde ahí se entra y se vuelve a ellas.
 *   Cuatro (con cuenta) toca "Yo también" en la tarjeta y queda sumada: el contador cuenta a quien tocó.
 *   La comunidad y las ganas de prueba se crean en la base local y se borran al final.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas y su lugar del catálogo.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';
import { primerNombre } from '../src/dominio/perfiles';

const TITULO = 'Ajedrez de prueba en Para vos';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

async function capturarTarjeta(pagina: Page, nombre: string) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`) });
}

test('Para vos con ganas · sin cuenta solo números y entrar; con cuenta "Yo también" suma', async ({ browser }) => {
  const [UNO, DOS, TRES, CUATRO] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre, TRES.nombre, CUATRO.nombre]);
  const idDe = (nombre: string) => perfiles!.find((p) => p.nombre === nombre)!.id as string;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const horas = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
  const slug = `para-vos-ganas-${Date.now().toString(36)}`;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug, nombre: 'Ajedrez de prueba', tipo: 'abierta', creada_por: idDe(UNO.nombre) }).select('id').single();
  expect(error).toBeNull();
  // Con 3 miembros la comunidad nace: recién ahí sus ganas se ven sin cuenta.
  for (const p of [UNO, DOS, TRES]) {
    await base.from('miembros').upsert({ comunidad_id: comunidad!.id, perfil_id: idDe(p.nombre) }, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true });
  }
  expect((await base.from('publicaciones').insert({ comunidad_id: comunidad!.id, autor_id: idDe(UNO.nombre), texto: 'Partidas de prueba', alcance: 'perfil' })).error).toBeNull();
  const { data: ganas, error: e2 } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(50), cierra_en: horas(25), minimo: 5, duracion_min: 120,
    lugar_id: lugar!.id, organizador_id: idDe(UNO.nombre), comunidad_id: comunidad!.id,
  }).select('id').single();
  expect(e2).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of [UNO, DOS]) {
    await base.from('inscripciones').upsert({ evento_id: ganas!.id, perfil_id: idDe(p.nombre) }, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true });
  }

  const anonimo = await browser.newContext();
  const cuatro = await browser.newContext({ storageState: sesionDe(CUATRO) });
  try {
    // Sin cuenta: la tarjeta de las ganas, con números y sin nadie.
    const sinCuenta = await anonimo.newPage();
    await sinCuenta.goto('/');
    const tarjeta = sinCuenta.getByRole('article', { name: `Ganas: ${TITULO}` });
    await tarjeta.scrollIntoViewIfNeeded();
    await expect(tarjeta).toBeVisible();
    await expect(tarjeta).toContainText(/Van 2 · Faltan \d/);
    await expect(tarjeta).not.toContainText(primerNombre(UNO.nombre));
    await expect(tarjeta).not.toContainText(primerNombre(DOS.nombre));
    await sinDesborde(sinCuenta);
    await capturarTarjeta(sinCuenta, 'para-vos-ganas-sin-cuenta');
    // "Yo también" abre la vista previa de esas ganas; su "Yo también" pide entrar y vuelve ahí.
    await tarjeta.getByRole('link', { name: 'Yo también' }).click();
    await expect(sinCuenta).toHaveURL(new RegExp(`/eventos/${ganas!.id}`));
    await sinCuenta.getByRole('button', { name: 'Yo también' }).click();
    await expect(sinCuenta).toHaveURL(/\/entrar/);

    // Con cuenta: "Yo también" desde la tarjeta suma a Cuatro.
    const conCuenta = await cuatro.newPage();
    await conCuenta.goto('/');
    const suya = conCuenta.getByRole('article', { name: `Ganas: ${TITULO}` });
    await suya.scrollIntoViewIfNeeded();
    await expect(suya).toBeVisible();
    await suya.getByRole('button', { name: 'Yo también' }).click();
    await expect(suya.getByRole('button', { name: 'Te sumaste' })).toBeVisible();
    await sinDesborde(conCuenta);
    await capturarTarjeta(conCuenta, 'para-vos-ganas-con-cuenta');
    await expect.poll(async () => (await base.from('inscripciones').select('perfil_id').eq('evento_id', ganas!.id).eq('perfil_id', idDe(CUATRO.nombre))).data?.length).toBe(1);
  } finally {
    await base.from('inscripciones').delete().eq('evento_id', ganas!.id);
    await base.from('eventos').delete().eq('id', ganas!.id);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    await anonimo.close();
    await cuatro.close();
  }
});
