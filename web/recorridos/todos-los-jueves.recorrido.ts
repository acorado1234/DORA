/**
 * RECORRIDO "TODOS LOS JUEVES" (v20261125a, pantalla): Uno organizó unas ganas que ya pasaron y a las que
 *   llegaron Dos, Tres y Cuatro (verificadas). Uno toca "Hacerlo cada semana" y ve "¿Armamos el …?" con
 *   "Sí, armalo" y "Esta semana no". "Esta semana no" corre la pregunta una semana. "Sí, armalo" abre el
 *   formulario ya lleno con la fecha del ritmo: nada se publica sin su toque. Dos, que solo fue, no ve nada
 *   del ritmo. Captura a 390 px sin desbordes.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, DOS, TRES, CUATRO] = PERSONAS;
const TITULO = 'Ajedrez de prueba de cada semana';
const SEMANA_MS = 7 * 24 * 3_600_000;
const FECHA_GT = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' });

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('Todos los jueves: quien organizó lo vuelve semanal, salta una semana y abre el borrador; quien fue no ve el ritmo', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: comunidad } = await base.from('comunidades').select('id, slug').limit(1).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

  // La comunidad tiene que haber nacido para abrir el formulario: los cuatro son miembros.
  for (const p of [UNO, DOS, TRES, CUATRO]) {
    const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }

  // Unas ganas de Uno, armadas a futuro y luego corridas al pasado (hace 30 h), con 3 llegadas verificadas.
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(72), minimo: 5, duracion_min: 120,
    lugar_id: lugar!.id, organizador_id: idDe(UNO), comunidad_id: comunidad!.id,
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of [UNO, DOS, TRES, CUATRO]) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const iniciaEn = new Date(Date.now() - 30 * 3_600_000);
  expect((await base.from('eventos').update({ inicia_en: iniciaEn.toISOString(), cierra_en: horas(-55) }).eq('id', ganas!.id)).error).toBeNull();
  for (const p of [DOS, TRES, CUATRO]) {
    expect((await base.from('llegadas').insert({ evento_id: ganas!.id, perfil_id: idDe(p), verificada: true })).error).toBeNull();
  }

  const enlace = `/eventos/${ganas!.id}`;
  const abrir = async (p: Persona) => {
    const pagina = await (await browser.newContext({ storageState: sesionDe(p) })).newPage();
    await pagina.goto(enlace);
    return pagina;
  };

  // Uno lo vuelve semanal.
  const uno = await abrir(UNO);
  const ritmo = uno.locator('[data-prueba="todos-los-jueves"]');
  await ritmo.getByRole('button', { name: 'Hacerlo cada semana' }).click();
  await expect(ritmo).toContainText('¿Armamos el');
  const primera = await ritmo.locator('p').first().textContent();
  await expect(ritmo.getByRole('link', { name: 'Sí, armalo' })).toHaveAttribute('href', `/comunidades/${comunidad!.slug}/eventos/nuevo?ritmo=${ganas!.id}`);

  // "Esta semana no": la pregunta se corre una semana, sin perder el ritmo.
  await ritmo.getByRole('button', { name: 'Esta semana no' }).click();
  await expect(ritmo.locator('p').first()).not.toHaveText(primera!);
  await expect(ritmo).toContainText('¿Armamos el');
  await ritmo.scrollIntoViewIfNeeded();
  await uno.screenshot({ path: path.join(CARPETA_CAPTURAS, 'todos-los-jueves.png'), fullPage: true });
  await sinDesborde(uno);

  // "Sí, armalo": el formulario llega lleno, dos semanas después de la última vez (una saltada). Nada se publicó.
  await ritmo.getByRole('link', { name: 'Sí, armalo' }).click();
  await expect(uno.locator('input[name="titulo"]')).toHaveValue(TITULO);
  await expect(uno.locator('input[name="fecha"]')).toHaveValue(FECHA_GT.format(new Date(iniciaEn.getTime() + 2 * SEMANA_MS)));
  const { count } = await base.from('eventos').select('id', { count: 'exact', head: true }).eq('titulo', TITULO);
  expect(count).toBe(1);

  // Dos fue, pero no organizó: no ve nada del ritmo.
  const dos = await abrir(DOS);
  await expect(dos.getByText(TITULO).first()).toBeVisible();
  await expect(dos.locator('[data-prueba="todos-los-jueves"]')).toHaveCount(0);

  for (const pagina of [uno, dos]) await pagina.context().close();
});
