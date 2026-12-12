/**
 * RECORRIDO "SE REPITE EL JUEVES: ¿VAS?" (v20261125a, criterio 4): Uno organizó unas ganas que ya pasaron,
 *   con ritmo semanal y a las que llegaron Dos, Tres y Cuatro. Uno ya armó las de la semana que viene
 *   (vienen de las anteriores, así que heredan el ritmo). En Mi semana, Dos ve "Se repite el …: ¿vas?" y
 *   con un toque en "Voy" queda apuntada; después la pregunta ya no sale. Uno, que organiza, no la ve.
 *   Captura a 390 px sin desbordes.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, DOS, TRES, CUATRO] = PERSONAS;
const TITULO = 'Ajedrez de prueba que se repite';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('Se repite: quien llegó la vez anterior ve "¿vas?" en Mi semana y se suma con un toque; quien organiza no', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: comunidad } = await base.from('comunidades').select('id').limit(1).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  // Un solo "ahora" para todo el recorrido: si cada hora tomara su propio Date.now(), 96 h y 72 h podían
  // quedar a 24 h menos 1 ms y la base (eventos_presencial_decide_24h) rechazaba las ganas.
  const ahora = Date.now();
  const horas = (h: number) => new Date(ahora + h * 3_600_000).toISOString();
  const ganasDeUno = (extra: Record<string, unknown>) => base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(72), minimo: 5, duracion_min: 120,
    lugar_id: lugar!.id, organizador_id: idDe(UNO), comunidad_id: comunidad!.id, ...extra,
  }).select('id').single();
  const aprobar = async (id: string) =>
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', id).neq('revision', 'no_requiere')).error).toBeNull();

  // Las de la vez anterior: armadas, corridas al pasado, con 3 llegadas y ritmo semanal.
  const { data: anterior, error } = await ganasDeUno({});
  expect(error).toBeNull();
  await aprobar(anterior!.id);
  for (const p of [UNO, DOS, TRES, CUATRO]) {
    expect((await base.from('inscripciones').insert({ evento_id: anterior!.id, perfil_id: idDe(p) })).error).toBeNull();
  }
  expect((await base.from('eventos').update({ inicia_en: horas(-30), cierra_en: horas(-55), ritmo: 'semanal' }).eq('id', anterior!.id)).error).toBeNull();
  for (const p of [DOS, TRES, CUATRO]) {
    expect((await base.from('llegadas').insert({ evento_id: anterior!.id, perfil_id: idDe(p), verificada: true })).error).toBeNull();
  }

  // Uno confirmó las de la semana que viene: vienen de las anteriores y heredan el ritmo.
  const { data: nuevas, error: e2 } = await ganasDeUno({ viene_de: anterior!.id });
  expect(e2).toBeNull();
  await aprobar(nuevas!.id);
  const { data: conRitmo } = await base.from('eventos').select('ritmo').eq('id', nuevas!.id).single();
  expect(conRitmo!.ritmo).toBe('semanal');

  const abrir = async (p: Persona) => {
    const pagina = await (await browser.newContext({ storageState: sesionDe(p) })).newPage();
    await pagina.goto('/semana');
    return pagina;
  };

  // Dos llegó la vez anterior: le pregunta "¿vas?" y con "Voy" queda apuntada.
  const dos = await abrir(DOS);
  const seRepite = dos.locator('[data-prueba="se-repite"]');
  await expect(seRepite).toContainText(/Se repite el \S+: ¿vas\?/);
  await expect(seRepite).toContainText(TITULO);
  await seRepite.scrollIntoViewIfNeeded();
  await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'se-repite.png'), fullPage: true });
  await sinDesborde(dos);
  await seRepite.getByRole('button', { name: 'Voy', exact: true }).click();
  await expect.poll(async () => (await base.from('inscripciones').select('perfil_id').eq('evento_id', nuevas!.id).eq('perfil_id', idDe(DOS))).data?.length).toBe(1);
  await dos.reload();
  await expect(dos.locator('[data-prueba="se-repite"]')).toHaveCount(0);

  // Uno organiza: no se pregunta a sí mismo.
  const uno = await abrir(UNO);
  await expect(uno.getByRole('heading', { name: 'Mi semana' })).toBeVisible();
  await expect(uno.locator('[data-prueba="se-repite"]')).toHaveCount(0);

  for (const pagina of [dos, uno]) await pagina.context().close();
});
