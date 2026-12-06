/**
 * RECORRIDO FEED (5 dic): la comunidad es el feed; la persona, una tarjeta; "Para vos" es lo primero al abrir.
 *   Uno publica una foto en el perfil de su comunidad (grilla con me gusta).
 *   Sin cuenta, "/" muestra la publicación (sin quién la escribió) y tocar me gusta lleva a entrar.
 *   Cuatro (no es miembro) le da me gusta y sigue la comunidad desde "Para vos"; en la comunidad cuenta 1 seguidor.
 *   Uno pone su frase y la ve en su tarjeta; Cuatro la ve en /personas/<Uno>, sin seguidores.
 *   La comunidad de prueba se crea en la base local y se borra al final, así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { primerNombre } from '../src/dominio/perfiles';

const FOTO = path.join(__dirname, 'foto-de-prueba.jpg');
const NOMBRE = 'Fotos de prueba';
const FRASE = 'Frase de prueba para la tarjeta.';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

async function capturar(pagina: Page, nombre: string) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });
}

/** Deja la celebración de nacimiento de esa comunidad como ya vista en este navegador (misma clave que useVistaUnaVez). */
async function celebracionYaVista(contexto: BrowserContext, comunidadId: string) {
  await contexto.addInitScript((clave) => window.localStorage.setItem(clave, '1'), `dora-nacio-visto-${comunidadId}`);
}

test('Feed · publicar en la comunidad, "Para vos" sin cuenta, me gusta, seguir y la tarjeta de la persona', async ({ browser }) => {
  const [UNO, DOS, TRES, CUATRO] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre, TRES.nombre, CUATRO.nombre]);
  const idDe = (nombre: string) => perfiles!.find((p) => p.nombre === nombre)!.id as string;
  const slug = `fotos-de-prueba-${Date.now().toString(36)}`;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug, nombre: NOMBRE, tipo: 'abierta', creada_por: idDe(UNO.nombre) }).select('id').single();
  expect(error).toBeNull();
  for (const p of [UNO, DOS, TRES]) {
    await base.from('miembros').upsert({ comunidad_id: comunidad!.id, perfil_id: idDe(p.nombre) }, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true });
  }

  const uno = await browser.newContext({ storageState: sesionDe(UNO) });
  const cuatro = await browser.newContext({ storageState: sesionDe(CUATRO) });
  const anonimo = await browser.newContext();
  try {
    // Uno publica una foto en el perfil de su comunidad.
    await celebracionYaVista(uno, comunidad!.id);
    const paginaUno = await uno.newPage();
    await paginaUno.goto(`/comunidades/${slug}`);
    await expect(paginaUno.getByRole('heading', { name: NOMBRE })).toBeVisible();
    await expect(paginaUno.getByRole('list', { name: 'Números de la comunidad' })).toBeVisible();
    const publicaciones = paginaUno.locator('#publicaciones');
    await publicaciones.locator('input[type="file"]').setInputFiles(FOTO);
    await publicaciones.getByLabel('Texto (opcional)').fill('Primera foto de prueba');
    await publicaciones.getByRole('button', { name: 'Publicar', exact: true }).click();
    const grilla = paginaUno.getByRole('list', { name: 'Publicaciones' });
    await expect(grilla.getByRole('link')).toHaveCount(1, { timeout: 30_000 });
    await capturar(paginaUno, 'feed-comunidad');
    await sinDesborde(paginaUno);

    // Sin cuenta: "Para vos" es lo primero, sin quién la escribió; tocar me gusta pide entrar.
    const visita = await anonimo.newPage();
    await visita.goto('/');
    const tarjeta = visita.getByRole('article', { name: `Publicación de ${NOMBRE}` });
    await expect(tarjeta).toBeVisible();
    await expect(tarjeta.getByText('Primera foto de prueba')).toBeVisible();
    await expect(visita.getByText(UNO.nombre)).toHaveCount(0);
    await expect(tarjeta.locator('img').first()).toBeVisible();
    await capturar(visita, 'feed-para-vos-sin-cuenta');
    await sinDesborde(visita);
    await tarjeta.getByRole('button', { name: /Me gusta/ }).click();
    await expect(visita).toHaveURL(/\/entrar\?para=feed/);
    await expect(visita.getByText('Al entrar, se vuelve directo a lo que estabas viendo.')).toBeVisible();

    // Cuatro (no es miembro): me gusta y Seguir desde "Para vos".
    const paginaCuatro = await cuatro.newPage();
    await paginaCuatro.goto('/');
    const suya = paginaCuatro.getByRole('article', { name: `Publicación de ${NOMBRE}` });
    await suya.getByRole('button', { name: /Me gusta/ }).click();
    await expect(suya.getByRole('button', { name: /Me gusta/ })).toHaveAttribute('aria-pressed', 'true');
    await suya.getByRole('button', { name: `Seguir ${NOMBRE}` }).click();
    await expect(suya.getByRole('button', { name: `Dejar de seguir ${NOMBRE}` })).toBeVisible();
    await paginaCuatro.reload();
    const otraVez = paginaCuatro.getByRole('article', { name: `Publicación de ${NOMBRE}` });
    await expect(otraVez.getByRole('button', { name: 'Me gusta, 1' })).toHaveAttribute('aria-pressed', 'true');
    await expect(otraVez.getByRole('button', { name: `Dejar de seguir ${NOMBRE}` })).toBeVisible();
    await expect(paginaCuatro.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Para vos' })).toHaveAttribute('aria-current', 'page');
    await capturar(paginaCuatro, 'feed-para-vos');

    await paginaCuatro.goto(`/comunidades/${slug}`);
    const numeros = paginaCuatro.getByRole('list', { name: 'Números de la comunidad' });
    await expect(numeros.getByText('Seguidor', { exact: true })).toBeVisible();
    await expect(paginaCuatro.getByRole('button', { name: `Dejar de seguir ${NOMBRE}` })).toBeVisible();
    await sinDesborde(paginaCuatro);

    // La tarjeta de la persona: frase, sin seguidores.
    await paginaUno.goto('/perfil');
    await paginaUno.getByLabel('Tu frase (opcional)').fill(FRASE);
    await paginaUno.getByRole('button', { name: 'Guardar frase' }).click();
    await expect(paginaUno.getByText('Listo, tu frase ya se ve.')).toBeVisible();
    await paginaUno.reload();
    await expect(paginaUno.getByRole('region', { name: 'Tu portada' }).getByText(FRASE)).toBeVisible();
    await capturar(paginaUno, 'feed-tarjeta-propia');
    await sinDesborde(paginaUno);

    await paginaCuatro.goto(`/personas/${idDe(UNO.nombre)}`);
    const deUno = paginaCuatro.getByRole('region', { name: `Perfil de ${primerNombre(UNO.nombre)}` });
    await expect(deUno.getByRole('heading', { name: primerNombre(UNO.nombre), exact: true })).toBeVisible();
    await expect(deUno.getByText(FRASE)).toBeVisible();
    await expect(paginaCuatro.getByText(/seguidor/i)).toHaveCount(0);
    await capturar(paginaCuatro, 'feed-tarjeta-de-otra-persona');
    await sinDesborde(paginaCuatro);
  } finally {
    await base.from('perfiles').update({ frase: null }).eq('id', idDe(UNO.nombre));
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    await uno.close();
    await cuatro.close();
    await anonimo.close();
  }
});
