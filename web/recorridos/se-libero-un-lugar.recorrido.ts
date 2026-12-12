/**
 * RECORRIDO "SE LIBERÓ UN LUGAR" (s47-2, pantalla): unas ganas en persona se arman con 5 (Uno aparta 2 lugares,
 *   Dos, Tres y Cuatro). Pasa la decisión y Cuatro toca "Ya no voy": quedan 4. Cinco abre el enlace y ve
 *   "Falta 1: se liberó un lugar" con la hora límite y "Yo voy", sin saber quién se bajó. Uno (que va) ve
 *   "Traé a alguien" y todavía no "Cómo llegar". Cinco toca "Yo voy" y las ganas vuelven a "Se armó".
 *   Captura a 390 px sin desbordes.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, DOS, TRES, CUATRO, CINCO] = PERSONAS;
const TITULO = 'Ajedrez de prueba del viernes';
const TEXTO_LIBERADO = 'Falta 1: se liberó un lugar';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('Se liberó un lugar: otra persona toma el lugar de quien se bajó y nunca se dice quién fue', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  // Un solo "ahora" para todo el recorrido: si cada hora tomara su propio Date.now(), 96 h y 72 h podían
  // quedar a 24 h menos 1 ms y la base (eventos_presencial_decide_24h) rechazaba las ganas.
  const ahora = Date.now();
  const horas = (h: number) => new Date(ahora + h * 3_600_000).toISOString();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(72), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  // Se arman con 5: Uno aparta 2 lugares (viene con alguien), más Dos, Tres y Cuatro. Ahí la base avisa "Se armó".
  for (const [p, cupos] of [[UNO, 2], [DOS, 1], [TRES, 1], [CUATRO, 1]] as const) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p), cupos };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
  }
  // Ya pasó la decisión (empiezan en 20 h; la decisión fue hace 5 h).
  expect((await base.from('eventos').update({ inicia_en: horas(20), cierra_en: horas(-5) }).eq('id', ganas!.id)).error).toBeNull();

  const enlace = `/eventos/${ganas!.id}`;
  const abrir = async (p: Persona) => {
    const pagina = await (await browser.newContext({ storageState: sesionDe(p), viewport: { width: 390, height: 844 } })).newPage();
    await pagina.goto(enlace);
    return pagina;
  };

  // Cuatro dice "Ya no voy" después de la decisión: quedan 4.
  const cuatro = await abrir(CUATRO);
  await cuatro.getByRole('button', { name: 'Ya no voy' }).click();
  await expect.poll(async () => (await base.from('inscripciones').select('perfil_id').eq('evento_id', ganas!.id).eq('perfil_id', idDe(CUATRO))).data?.length)
    .toBe(0);

  // Uno (va y organiza) ve que se liberó un lugar, "Traé a alguien" y todavía no "Cómo llegar".
  const uno = await abrir(UNO);
  await expect(uno.getByRole('status').filter({ hasText: TEXTO_LIBERADO })).toContainText('Si no se completa antes de las');
  await expect(uno.getByText('Se liberó un lugar.', { exact: true })).toBeVisible();
  await expect(uno.getByRole('link', { name: 'Invitar', exact: true })).toBeVisible();
  await expect(uno.getByText('Abrir en Maps')).toHaveCount(0);

  // Cinco abre el enlace: ve cuánto falta y la hora límite, con "Yo voy"; nunca quién se bajó.
  const cinco = await abrir(CINCO);
  const aviso = cinco.getByRole('status').filter({ hasText: TEXTO_LIBERADO });
  await expect(aviso).toContainText('Si no se completa antes de las');
  await expect(cinco.getByText(CUATRO.nombre)).toHaveCount(0);
  await expect(cinco.getByText('Abrir en Maps')).toHaveCount(0);
  await cinco.screenshot({ path: path.join(CARPETA_CAPTURAS, 'se-libero-un-lugar.png'), fullPage: true });
  await sinDesborde(cinco);

  // Cinco toma el lugar: vuelve a "Se armó" y desaparece el aviso.
  await cinco.getByRole('button', { name: 'Yo voy' }).click();
  await expect.poll(async () => (await base.from('inscripciones').select('perfil_id').eq('evento_id', ganas!.id).eq('perfil_id', idDe(CINCO))).data?.length)
    .toBe(1);
  await cinco.reload();
  await expect(cinco.getByText('Se armó', { exact: true }).first()).toBeVisible();
  await expect(cinco.getByText(TEXTO_LIBERADO)).toHaveCount(0);
  await expect(cinco.getByText(CUATRO.nombre)).toHaveCount(0);
  await sinDesborde(cinco);

  for (const pagina of [cuatro, uno, cinco]) await pagina.context().close();
});
