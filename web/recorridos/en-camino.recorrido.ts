/**
 * RECORRIDO "VOY EN CAMINO" (s21-3): en el encuentro armado, de 2 h antes a 1 h después, quien confirmó avisa con un toque.
 *   30 min antes: Dos toca "Voy en camino" y ve "1 ya va en camino"; Tres toca "No encuentro el lugar" y ve el punto de
 *   encuentro; Uno (organiza) recibe el aviso y ve la lista con nombre e inicial; Cuatro (sin confirmar) no ve botones;
 *   3 h antes nadie ve los botones; Cinco, ya sin apuntarse, tampoco. La hora se simula moviendo inicia_en.
 * Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas. Mientras corre, aparta (cancela) los
 * encuentros de las 3 h alrededor que dejaron otros recorridos y al final los devuelve como estaban.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  return contexto.newPage();
}

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const enMinutos = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

test('Voy en camino · avisos de un toque, solo para quien confirmó y dentro de la ventana', async ({ browser }) => {
  const [UNO, DOS, TRES, CUATRO, CINCO] = PERSONAS;
  const base = baseLocal();
  const { data: lugar, error: errorLugar } = await base.from('lugares').insert({
    nombre: 'Parque en camino de prueba', tipo: 'municipal', direccion: 'Calzada de prueba 5-10, Zona 1', zona: 'Zona 1',
    latitud: 14.6351, longitud: -90.5071,
  }).select('id').single();
  expect(errorLugar).toBeNull();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Caminata en camino', modalidad: 'presencial', inicia_en: enMinutos(48 * 60), cierra_en: enMinutos(23 * 60), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  // Las cinco se apuntan mientras se puede; Uno, Dos y Tres ya dijeron "Sí, voy"; Cuatro y Cinco no contestaron.
  for (const p of PERSONAS) {
    const confirmado_en = [UNO, DOS, TRES].includes(p) ? new Date().toISOString() : null;
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p), confirmado_en };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
  }
  expect((await base.from('puntos_encuentro').insert({ evento_id: ganas!.id, texto: 'Junto a la fuente' })).error).toBeNull();
  const moverA = async (minutos: number) => {
    const inicia = Date.now() + minutos * 60_000;
    const cambio = { inicia_en: new Date(inicia).toISOString(), cierra_en: new Date(inicia - 24 * 3_600_000).toISOString() };
    expect((await base.from('eventos').update(cambio).eq('id', ganas!.id)).error).toBeNull();
  };
  const enCamino = (pagina: Page) => pagina.getByRole('region', { name: 'En camino' });
  const boton = (pagina: Page, nombre: string) => enCamino(pagina).getByRole('button', { name: nombre, exact: true });
  await moverA(30);
  const { data: cercanos } = await base.from('eventos').select('id').eq('cancelado', false).neq('id', ganas!.id)
    .gte('inicia_en', enMinutos(-180)).lte('inicia_en', enMinutos(180));
  const apartados = (cercanos ?? []).map((e) => e.id);
  if (apartados.length > 0) expect((await base.from('eventos').update({ cancelado: true }).in('id', apartados)).error).toBeNull();

  const [uno, dos, tres, cuatro, cinco] = await Promise.all([UNO, DOS, TRES, CUATRO, CINCO].map((p) => abrirComo(browser, p)));
  const url = `/eventos/${ganas!.id}`;
  try {
    // Dos: "Voy en camino" queda marcado y el grupo ve el conteo.
    await dos.goto(url);
    await boton(dos, 'Voy en camino').click();
    await expect(boton(dos, 'Voy en camino')).toHaveAttribute('aria-pressed', 'true');
    await expect(enCamino(dos).getByText('1 ya va en camino')).toBeVisible();
    await expect(enCamino(dos).getByRole('textbox')).toHaveCount(0);
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'en-camino-1-voy.png'), fullPage: true });
    await sinDesborde(dos);

    // Tres: "No encuentro el lugar" abre ahí mismo el punto de encuentro y Cómo llegar.
    await tres.goto(url);
    await boton(tres, 'No encuentro el lugar').click();
    await expect(enCamino(tres).getByText('Punto de encuentro: Junto a la fuente')).toBeVisible();
    await expect(enCamino(tres).getByRole('link', { name: 'Abrir en Maps' })).toHaveAttribute('href', /14\.6351/);
    await expect(enCamino(tres).getByText('1 ya va en camino · 1 no encuentra el lugar')).toBeVisible();
    await expect(enCamino(tres).getByRole('list', { name: 'Quiénes avisaron' })).toHaveCount(0);
    await tres.screenshot({ path: path.join(CARPETA_CAPTURAS, 'en-camino-2-no-encuentro.png'), fullPage: true });
    await sinDesborde(tres);

    // Uno (organiza): el aviso en la campana y la lista con nombre e inicial.
    await uno.goto('/avisos');
    await expect(uno.getByText('Prueba T. no encuentra el lugar de Caminata en camino.')).toBeVisible();
    await uno.goto(url);
    const lista = enCamino(uno).getByRole('list', { name: 'Quiénes avisaron' });
    await expect(lista.getByText('No encuentran el lugar · Prueba T.')).toBeVisible();
    await expect(lista.getByText('En camino · Prueba D.')).toBeVisible();
    await uno.screenshot({ path: path.join(CARPETA_CAPTURAS, 'en-camino-3-quien-recibe.png'), fullPage: true });
    await sinDesborde(uno);

    // Cuatro no confirmó: ve cuántos van, sin botones.
    await cuatro.goto(url);
    await expect(enCamino(cuatro).getByText('1 ya va en camino · 1 no encuentra el lugar')).toBeVisible();
    await expect(enCamino(cuatro).getByRole('button')).toHaveCount(0);

    // 3 h antes: la ventana todavía no abre, nadie ve los botones.
    await moverA(180);
    await dos.reload();
    await expect(dos.getByRole('heading', { name: 'Caminata en camino' })).toBeVisible();
    await expect(enCamino(dos)).toHaveCount(0);

    // Cinco ya no está apuntada: no ve nada de esto.
    await moverA(30);
    expect((await base.from('inscripciones').delete().eq('evento_id', ganas!.id).eq('perfil_id', idDe(CINCO))).error).toBeNull();
    await cinco.goto(url);
    await expect(cinco.getByRole('heading', { name: 'Caminata en camino' })).toBeVisible();
    await expect(enCamino(cinco)).toHaveCount(0);
  } finally {
    await Promise.all([uno, dos, tres, cuatro, cinco].map((p) => p.context().close()));
    await base.from('eventos').update({ cancelado: true }).eq('id', ganas!.id);
    if (apartados.length > 0) await base.from('eventos').update({ cancelado: false }).in('id', apartados);
  }
});
