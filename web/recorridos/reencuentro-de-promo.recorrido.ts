/**
 * RECORRIDO "REENCUENTRO DE PROMO" (s75-1): la plantilla de "Tengo ganas de…" para volver a verse con la promo.
 *   En una comunidad abierta recién nacida (Uno, Dos y Tres), Uno abre "¿Reencuentro de promo?", escribe "Promo 2014"
 *   y "Colegio X", toca "Usar este nombre" y el nombre queda "Reencuentro promo 2014 · Colegio X", en persona y con el
 *   mínimo de siempre (5). En una comunidad de institución, el mismo formulario sale sin la plantilla.
 *   Que una cuenta de estudiante no la vea lo prueba dominio/reencuentro-de-promo.test.ts (hoy la base no tiene cuentas de 13 a 17).
 *   Foto a 390 px: reencuentro-de-promo. Las comunidades nacen y se borran aquí.
 *   Va después de dora.recorrido.ts (orden alfabético), que es quien les pone nombre a las personas de prueba.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe, type Persona } from './personas';

const [UNO, DOS, TRES] = PERSONAS;

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona), viewport: { width: 390, height: 844 } });
  return contexto.newPage();
}

test('Reencuentro de promo · arma el nombre en una comunidad abierta y no sale en una de institución', async ({ browser }) => {
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre, TRES.nombre]);
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const hoy = Date.now();
  const { data: comunidades, error } = await base.from('comunidades').insert([
    { slug: `promo-abierta-${hoy}`, nombre: 'Promo de prueba', tipo: 'abierta', area: 'juegos', departamento: 'Guatemala', verificada: false, creada_por: idDe(UNO) },
    { slug: `promo-colegio-${hoy}`, nombre: 'Colegio de prueba', tipo: 'institucion', area: 'arte', verificada: true, creada_por: idDe(UNO) },
  ]).select('id, slug, tipo');
  expect(error).toBeNull();
  const [abierta, colegio] = ['abierta', 'institucion'].map((tipo) => comunidades!.find((c) => c.tipo === tipo)!);
  try {
    const filas = comunidades!.flatMap((c) => [UNO, DOS, TRES].map((p) => ({ comunidad_id: c.id, perfil_id: idDe(p) })));
    expect((await base.from('miembros').upsert(filas, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();

    const uno = await abrirComo(browser, UNO);
    await uno.goto(`/comunidades/${abierta.slug}/eventos/nuevo`);
    await uno.getByRole('radio', { name: /Virtual/ }).check();
    await uno.getByText('¿Reencuentro de promo?').click();
    const usar = uno.getByRole('button', { name: 'Usar este nombre' });
    await expect(usar).toBeDisabled();
    await uno.getByLabel('Tu promo').fill('Promo 2014');
    await uno.getByLabel('Colegio', { exact: true }).fill('Colegio X');
    await usar.click();
    await expect(uno.getByLabel('Nombre')).toHaveValue('Reencuentro promo 2014 · Colegio X');
    await expect(uno.getByRole('radio', { name: /En persona/ })).toBeChecked();
    await expect(uno.getByLabel('Se arma con')).toHaveValue('5');
    await expect(uno.getByRole('searchbox', { name: 'Lugar' })).toBeVisible();
    await sinDesborde(uno);
    await capturar(uno, 'reencuentro-de-promo');

    await uno.goto(`/comunidades/${colegio.slug}/eventos/nuevo`);
    await expect(uno.getByLabel('Nombre')).toBeVisible();
    await expect(uno.getByText('¿Reencuentro de promo?')).toHaveCount(0);
    await uno.context().close();
  } finally {
    await base.from('comunidades').delete().in('id', comunidades!.map((c) => c.id));
  }
});
