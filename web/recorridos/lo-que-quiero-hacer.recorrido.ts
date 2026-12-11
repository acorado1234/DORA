/**
 * RECORRIDO "LO QUE QUIERO HACER" (s26-4): Uno abre su perfil, ve "Lo que quiero hacer" y "Agregar" la lleva a "Tengo ganas de…".
 *   Sus ganas "Escalar en zona 16 (prueba)" (comunidad abierta, lugar del catálogo) aparecen en su perfil.
 *   Dos (18+) abre el perfil de Uno, las ve en "Lo que quiere hacer" y toca "Yo también": queda sumada (el flujo de siempre).
 *   Sin sesión, el perfil manda a /entrar. Las ganas se crean en la base local y al final se cancelan (sin Dos adentro), como las de los demás recorridos. Capturas a 390 px sin desbordes.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, DOS] = PERSONAS;
const TITULO = 'Escalar en zona 16 (prueba)';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });

test('Lo que quiero hacer: Uno ve sus ganas en su perfil y Dos se suma desde ahí', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: comunidad } = await base.from('comunidades').select('id').eq('tipo', 'abierta').limit(1).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre]);
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id as string;
  const abrir = async (p: Persona) => (await browser.newContext({ storageState: sesionDe(p), viewport: { width: 390, height: 844 } })).newPage();
  const horas = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

  const uno = await abrir(UNO);
  const dos = await abrir(DOS);
  let ganas: string | null = null;
  try {
    // "Agregar" lleva a "Tengo ganas de…".
    await uno.goto('/perfil');
    const mia = uno.getByRole('region', { name: 'Lo que quiero hacer' });
    await mia.getByRole('link', { name: 'Agregar' }).click();
    await expect(uno).toHaveURL(/\/ganas\/nueva$/);

    // Las ganas de Uno (como si las hubiera publicado desde ahí, las más cercanas de todas) aparecen en su perfil.
    const { data, error } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', inicia_en: horas(26), cierra_en: horas(2), minimo: 5, duracion_min: 120,
      lugar_id: lugar!.id, organizador_id: idDe(UNO), comunidad_id: comunidad!.id,
    }).select('id').single();
    expect(error).toBeNull();
    ganas = data!.id as string;
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas).neq('revision', 'no_requiere')).error).toBeNull();
    // Otros recorridos dejan ganas de Uno: con "todas" se ve la lista entera (hasta 30), de la más cercana a la más lejana.
    await uno.goto('/perfil?ganas=todas');
    await expect(mia.getByText(TITULO)).toBeVisible();
    await expect(mia.getByRole('button', { name: 'Yo también' })).toHaveCount(0);
    await mia.scrollIntoViewIfNeeded();
    await capturar(uno, 'lo-que-quiero-hacer');
    await sinDesborde(uno);

    // Dos las ve en el perfil de Uno y se suma con "Yo también".
    await dos.goto(`/personas/${idDe(UNO)}?ganas=todas`);
    const suya = dos.getByRole('region', { name: 'Lo que quiere hacer' });
    const fila = suya.getByRole('listitem').filter({ hasText: TITULO });
    await expect(fila).toBeVisible();
    await capturar(dos, 'lo-que-quiere-hacer-otra-persona');
    await sinDesborde(dos);
    await fila.getByRole('button', { name: 'Yo también' }).click();
    await expect(fila.getByRole('button', { name: 'Te sumaste' })).toBeVisible();
    await expect.poll(async () => (await base.from('inscripciones').select('perfil_id').eq('evento_id', ganas!).eq('perfil_id', idDe(DOS))).data?.length).toBe(1);
    await dos.reload();
    await expect(fila.getByText('Ya vas')).toBeVisible(); // Dos ya va a otras ganas de Uno: se mira solo esta fila

    // Sin sesión: a entrar, sin ver las ganas.
    const visita = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await visita.goto(`/personas/${idDe(UNO)}`);
    await expect(visita).toHaveURL(/\/entrar/);
    await expect(visita.getByText(TITULO)).toHaveCount(0);
    await visita.context().close();
  } finally {
    if (ganas) {
      await base.from('inscripciones').delete().eq('evento_id', ganas).eq('perfil_id', idDe(DOS));
      await base.from('eventos').update({ cancelado: true }).eq('id', ganas);
    }
    await uno.context().close();
    await dos.context().close();
  }
});
