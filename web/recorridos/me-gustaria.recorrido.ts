/**
 * RECORRIDO "ME GUSTARÍA" (s55-2): Dos no tiene zona; su primer toque en Cerca la pide ahí mismo y queda en su perfil.
 *   La idea queda marcada al recargar, otro toque la quita y con menos de 3 personas no sale ningún número.
 *   Tres y Cuatro, de la misma zona, marcan lo mismo: Dos ve "Somos 3 con ganas de…", sin nombres, y "Armarlas"
 *   abre el formulario con la idea. Sin marcas, ninguna idea sale dos veces en Cerca ("Ideas para esta semana" va arriba). Al final se quita lo marcado y cada quien recupera la zona que tenía.
 */
import { expect, test, type Page } from '@playwright/test';
import { ideasParaPersona } from '../src/dominio/ideas';
import { sugeridasSinRepetir, textoDeCuantos } from '../src/dominio/me-gustaria';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe, type Persona } from './personas';

const [, DOS, TRES, CUATRO] = PERSONAS;
const TRIO = [DOS, TRES, CUATRO];
const ZONA = 'Zona 10';
const INTERESES = ['tecnologia', 'deporte'];

test('Me gustaría: tres quieren lo mismo en Zona 10 y la primera ve "Somos 3"', async ({ browser }) => {
  const [idea] = sugeridasSinRepetir(INTERESES, ideasParaPersona(INTERESES), []);
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre, intereses').in('nombre', TRIO.map((p) => p.nombre));
  const ids = perfiles!.map((p) => p.id as string);
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id as string;
  const { data: zonasDeAntes } = await base.from('zonas_de_perfil').select('perfil_id, zona').in('perfil_id', ids);
  const abrirCerca = async (p: Persona) => {
    const pagina = await (await browser.newContext({ storageState: sesionDe(p), viewport: { width: 390, height: 844 } })).newPage();
    await pagina.goto('/inicio');
    return pagina;
  };
  const bloque = (pagina: Page) => pagina.getByRole('region', { name: 'Me gustaría' });
  const opcion = (pagina: Page) => bloque(pagina).getByRole('button', { name: idea.titulo, exact: true });
  const marcasGuardadas = async (p: Persona) => (await base.from('quereres').select('idea, zona').eq('perfil_id', idDe(p))).data;
  const abiertas: Page[] = [];

  try {
    expect((await base.from('perfiles').update({ intereses: INTERESES }).in('id', ids)).error).toBeNull();
    expect((await base.from('zonas_de_perfil').delete().in('perfil_id', ids)).error).toBeNull();
    expect((await base.from('zonas_de_perfil').insert([TRES, CUATRO].map((p) => ({ perfil_id: idDe(p), zona: ZONA })))).error).toBeNull();

    const dos = await abrirCerca(DOS);
    abiertas.push(dos);
    await expect(bloque(dos).getByRole('button')).toHaveCount(6);
    await expect(bloque(dos).getByText('Sé de los primeros')).toBeVisible();
    const arriba = dos.getByRole('region', { name: 'Ideas para esta semana' }).getByRole('link', { name: /^Armarlas: / });
    const titulosDeArriba = await arriba.evaluateAll((enlaces) => enlaces.map((e) => e.getAttribute('aria-label')!.replace('Armarlas: ', '')));
    const titulos = [...titulosDeArriba, ...await bloque(dos).getByRole('button').allInnerTexts()].map((t) => t.trim());
    expect(titulosDeArriba.length).toBeGreaterThan(0);
    expect(new Set(titulos).size, titulos.join(' · ')).toBe(titulos.length);
    for (const boton of await bloque(dos).getByRole('button').all()) {
      expect((await boton.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }

    // Viene de su perfil, que Next deja escondido con su propio selector de zona: cada uno tiene su id.
    await dos.goto('/perfil');
    await expect(dos.getByLabel('Tu zona (opcional)')).toBeVisible();
    await dos.getByRole('navigation').getByRole('link', { name: 'Cerca' }).click();

    // Sin zona: la pide ahí mismo, sin salir de Cerca.
    await opcion(dos).click();
    await expect(bloque(dos).getByLabel('¿En qué zona te queda bien?')).toBeInViewport();
    const idsDeZona = await dos.locator('select[name=zona]').evaluateAll((campos) => campos.map((c) => c.id));
    expect(idsDeZona).toHaveLength(2);
    expect(new Set(idsDeZona).size).toBe(2);
    await bloque(dos).getByRole('button', { name: 'Ahora no' }).click();
    await expect(opcion(dos)).toHaveAttribute('aria-pressed', 'false');
    await opcion(dos).click();
    await capturar(dos, 'me-gustaria-1-pide-zona');
    await sinDesborde(dos);
    await bloque(dos).getByLabel('¿En qué zona te queda bien?').selectOption(ZONA);
    await bloque(dos).getByRole('button', { name: 'Guardar' }).click();
    await expect(opcion(dos)).toHaveAttribute('aria-pressed', 'true');
    await expect(bloque(dos).getByText(`Tocá lo que harías en ${ZONA}`)).toBeVisible();
    await expect(dos).toHaveURL(/\/inicio$/);
    expect(await marcasGuardadas(DOS)).toEqual([{ idea: idea.id, zona: ZONA }]);

    // Sigue marcada al recargar; otro toque la quita. Con una sola persona, ningún número.
    await dos.reload();
    await expect(opcion(dos)).toHaveAttribute('aria-pressed', 'true');
    await expect(bloque(dos).getByText('Sos de los primeros')).toBeVisible();
    await expect(bloque(dos).getByText(/Somos|Hay \d/)).toHaveCount(0);
    await opcion(dos).click();
    await expect(opcion(dos)).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => marcasGuardadas(DOS)).toEqual([]);
    await opcion(dos).click();
    await expect(opcion(dos)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await marcasGuardadas(DOS))?.length).toBe(1);

    for (const persona of [TRES, CUATRO]) {
      const pagina = await abrirCerca(persona);
      abiertas.push(pagina);
      await expect(bloque(pagina).getByText(/Somos|Hay \d/)).toHaveCount(0);
      await opcion(pagina).click();
      await expect.poll(async () => (await marcasGuardadas(persona))?.length).toBe(1);
    }

    // Ya son 3: la primera lo ve, sin saber quiénes son, y puede armarlas.
    await dos.reload();
    await expect(bloque(dos).getByText(textoDeCuantos(idea, ZONA, 3, true))).toBeVisible();
    for (const otra of [TRES, CUATRO]) await expect(bloque(dos)).not.toContainText(otra.nombre);
    await expect(bloque(dos).getByRole('img')).toHaveCount(0);
    await capturar(dos, 'me-gustaria-2-somos-3');
    await sinDesborde(dos);
    await bloque(dos).getByRole('link', { name: `Armarlas: ${idea.titulo}` }).click();
    await expect(dos).toHaveURL(new RegExp(`idea=${idea.id}`));
  } finally {
    await base.from('quereres').delete().in('perfil_id', ids);
    await base.from('zonas_de_perfil').delete().in('perfil_id', ids);
    if (zonasDeAntes?.length) await base.from('zonas_de_perfil').insert(zonasDeAntes);
    for (const p of perfiles!) await base.from('perfiles').update({ intereses: p.intereses }).eq('id', p.id);
    for (const pagina of abiertas) await pagina.context().close();
  }
});
