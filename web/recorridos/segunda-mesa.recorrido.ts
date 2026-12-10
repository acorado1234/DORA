/**
 * RECORRIDO "SE LLENÓ. ARMÁ OTRA IGUAL" (s48-1, la segunda mesa): unas ganas en persona de una comunidad se llenan
 *   (cupo de 5: Uno aparta 2 lugares, Dos, Tres y Cuatro). Cinco, que se quedó afuera, abre el enlace y ve
 *   "Se llenó." con "Armá otra igual", que abre "Tengo ganas de…" ya lleno (mismo plan, día y hora) sin crear nada.
 *   Después Dos tira unas ganas parecidas en la comunidad: Cinco ve primero "Ya hay unas ganas así" con "Ver y sumarme".
 *   Uno (organiza) no ve la oferta. Sin cuenta, "Yo también" lleva a entrar y vuelve a la página, donde sale la oferta.
 *   Capturas a 390 px sin desbordes.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, DOS, TRES, CUATRO, CINCO] = PERSONAS;
const TITULO = 'Ajedrez de prueba que se llenó';
const PARECIDA = 'Ajedrez de prueba parecido';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });

test('Se llenó: quien se quedó afuera arma otra igual (o se suma a una parecida); nada se crea solo', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: comunidad } = await base.from('comunidades').select('id').limit(1).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
  const ganasDe = async (p: Persona, titulo: string, extra: Record<string, unknown>) => {
    const { data, error } = await base.from('eventos').insert({
      titulo, modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(72), minimo: 5, duracion_min: 120,
      lugar_id: lugar!.id, organizador_id: idDe(p), comunidad_id: comunidad!.id, ...extra,
    }).select('id').single();
    expect(error).toBeNull();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', data!.id).neq('revision', 'no_requiere')).error).toBeNull();
    return data!.id as string;
  };

  // Unas ganas con cupo de 5 que se llenan: Uno aparta 2 lugares, más Dos, Tres y Cuatro.
  const llenas = await ganasDe(UNO, TITULO, { maximo: 5 });
  for (const [p, cupos] of [[UNO, 2], [DOS, 1], [TRES, 1], [CUATRO, 1]] as const) {
    const fila = { evento_id: llenas, perfil_id: idDe(p), cupos };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
  }
  const enlace = `/eventos/${llenas}`;
  const abrir = async (p: Persona) => {
    const pagina = await (await browser.newContext({ storageState: sesionDe(p), viewport: { width: 390, height: 844 } })).newPage();
    await pagina.goto(enlace);
    return pagina;
  };
  const cuantasGanas = async () => (await base.from('eventos').select('id').eq('titulo', TITULO)).data?.length;

  // Uno organiza: no ve la oferta.
  const uno = await abrir(UNO);
  await expect(uno.getByText(TITULO).first()).toBeVisible();
  await expect(uno.getByRole('link', { name: 'Armá otra igual' })).toHaveCount(0);

  // Cinco se quedó afuera: "Se llenó." y "Armá otra igual" abre el formulario ya lleno, sin crear nada.
  const cinco = await abrir(CINCO);
  const oferta = cinco.getByRole('region', { name: 'Se llenó' });
  await expect(oferta).toContainText('Armá otra igual');
  await capturar(cinco, 'segunda-mesa');
  await sinDesborde(cinco);
  await oferta.getByRole('link', { name: 'Armá otra igual' }).click();
  await expect(cinco).toHaveURL(new RegExp(`/eventos/nuevo\\?otra=${llenas}$`));
  await expect(cinco.getByLabel('Nombre')).toHaveValue(TITULO);
  await capturar(cinco, 'segunda-mesa-formulario');
  await sinDesborde(cinco);
  expect(await cuantasGanas()).toBe(1);

  // Dos tira unas ganas parecidas en la comunidad, a la misma hora (la más cercana, aunque otros recorridos dejen ganas
  // armándose en la comunidad): Cinco ve primero "Ya hay unas ganas así".
  const { data: hora } = await base.from('eventos').select('inicia_en, cierra_en').eq('id', llenas).single();
  const parecida = await ganasDe(DOS, PARECIDA, { inicia_en: hora!.inicia_en, cierra_en: hora!.cierra_en });
  await cinco.goto(enlace);
  await expect(oferta.getByText('Ya hay unas ganas así:')).toBeVisible();
  await expect(oferta).toContainText(PARECIDA);
  await expect(oferta.getByRole('link', { name: 'Ver y sumarme' })).toHaveAttribute('href', `/eventos/${parecida}`);
  await expect(oferta.getByRole('link', { name: 'Armá otra igual' })).toBeVisible();
  await capturar(cinco, 'segunda-mesa-parecida');
  await sinDesborde(cinco);

  // Sin cuenta: la vista previa; "Yo también" lleva a entrar y de ahí vuelve a esta página (donde sale la oferta).
  const visita = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await visita.goto(enlace);
  await visita.getByRole('button', { name: 'Yo también' }).click();
  await expect(visita).toHaveURL(/\/entrar/);
  await sinDesborde(visita);

  for (const pagina of [uno, cinco, visita]) await pagina.context().close();
});
