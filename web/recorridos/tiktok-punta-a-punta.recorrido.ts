/**
 * RECORRIDO "LLEGUÉ POR TIKTOK" (t06): el camino completo de quien ve el video, en el navegador de TikTok.
 *   /se-arma?de=tiktok → unas ganas ("Faltan 2") → "Yo también" → entrar con su correo → su perfil → "Sí, me sumo"
 *   → "Falta 1" → se suma alguien más → "¡Se armó!" al volver a abrir el enlace.
 *   Solo mirar no guarda adónde volver (dora_volver): eso pasa al tocar "Yo también".
 *   Crea sus ganas y su cuenta, y las borra al final.
 */
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import path from 'node:path';
import { CORREO_TRAE_CODIGO } from '../src/dominio/acceso';
import { baseLocal, CARPETA_CAPTURAS, horasDesdeAhora, PERSONAS, ultimoCorreoDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const NAVEGADOR_DE_TIKTOK = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_35.1.0 BytedanceWebview/d8a21c6';
const TITULO = 'Vóley del video de prueba';
const VEINTISIETE: Persona = { numero: 27, nombre: 'Prueba Veintisiete', correo: 'prueba27@dora.test' };

/** Foto del paso y, de una vez, que nada se salga de los 390 px ni haya imágenes rotas. */
async function capturar(pagina: Page, nombre: string) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`) });
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
  const rotas = await pagina.locator('img').evaluateAll((imagenes) => imagenes
    .filter((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth === 0).map((i) => i.getAttribute('src')));
  expect(rotas, 'hay imágenes que no cargan').toEqual([]);
}

async function dondeVuelve(contexto: BrowserContext): Promise<string | undefined> {
  const guardado = (await contexto.cookies()).find((c) => c.name === 'dora_volver')?.value;
  return guardado && decodeURIComponent(guardado);
}

/** Pide el correo y entra con lo que trae: el código o el enlace, en el mismo navegador. */
async function entrarConCorreo(pagina: Page, persona: Persona) {
  await pagina.getByLabel('Tu correo').fill(persona.correo);
  await pagina.getByRole('button', { name: /^Mandarme (un código|el enlace)$/ }).click();
  await expect(pagina.getByText('Revisá tu correo')).toBeVisible();
  const correo = await ultimoCorreoDe(persona);
  if (CORREO_TRAE_CODIGO) {
    await pagina.getByLabel('Código').fill(correo.html.match(/>\s*(\d{6})\s*</)![1]);
    await pagina.getByRole('button', { name: 'Entrar', exact: true }).click();
  } else {
    const enlace = [...correo.html.matchAll(/href="([^"]+)"/g)].map(([, url]) => url).find((url) => url.includes('/auth/confirmar?'))!;
    await pagina.goto(enlace.replaceAll('&amp;', '&'));
  }
}

test('Llegué por TikTok · del enlace de la bio a "¡Se armó!", sin cuenta al empezar', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (n: number) => perfiles!.find((p) => p.nombre === PERSONAS[n].nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();

  // Piden 6 porque Uno a Cinco ya coincidieron en otros recorridos: con 5, el mínimo les bajaría a 3.
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(26), cierra_en: enHoras(2), minimo: 6, organizador_id: idDe(0),
  }).select('id').single();
  expect(error).toBeNull();
  const enlace = `/eventos/${ganas!.id}`;
  const sumar = async (n: number) => {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(n) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  };

  const contexto = await browser.newContext({ userAgent: NAVEGADOR_DE_TIKTOK });
  const otraVisita = await browser.newContext({ userAgent: NAVEGADOR_DE_TIKTOK });
  try {
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const n of [0, 1, 2, 3]) await sumar(n);

    // El enlace de la bio: ve la lista. Con todo precargado, todavía no hay adónde volver.
    const visita = await contexto.newPage();
    await visita.goto('/se-arma?de=tiktok', { waitUntil: 'networkidle' });
    const fila = visita.getByRole('link', { name: TITULO });
    // La lista trae 10 y primero las que menos faltan: si otros recorridos dejan muchas con "Falta 1", esta no sale.
    await expect(fila, 'estas ganas tienen que estar entre las 10 de la lista').toContainText('Faltan 2');
    expect(await dondeVuelve(contexto)).toBeUndefined();
    await fila.scrollIntoViewIfNeeded();
    await capturar(visita, 'tiktok-1-se-arma');

    // Unas ganas: cuántos faltan y "Yo también" a la vista. Mirar tampoco guarda nada.
    await fila.click();
    await expect(visita).toHaveURL(new RegExp(`${enlace}$`));
    // Next deja la lista escondida detrás (para volver rápido): se mira solo lo visible.
    await expect(visita.getByText('Faltan 2', { exact: true }).filter({ visible: true })).toBeInViewport();
    await visita.waitForLoadState('networkidle');
    expect(await dondeVuelve(contexto)).toBeUndefined();
    await capturar(visita, 'tiktok-2-ganas');

    // "Yo también" lleva a entrar y recuerda estas ganas.
    await visita.getByRole('button', { name: 'Yo también' }).click();
    await expect(visita).toHaveURL(/\/entrar\?para=ganas$/);
    expect(await dondeVuelve(contexto)).toBe(`${enlace}?sumarme=1`);
    await capturar(visita, 'tiktok-3-entrar');
    await entrarConCorreo(visita, VEINTISIETE);

    // Es nueva: su perfil, y vuelve directo a las ganas con un solo botón.
    await expect(visita).toHaveURL(/\/bienvenida$/);
    await visita.getByLabel('Tu nombre').fill(VEINTISIETE.nombre);
    await visita.getByLabel('Deporte').check();
    await visita.getByLabel(/Tengo 18 años o más/).check();
    await capturar(visita, 'tiktok-4-perfil');
    await visita.getByRole('button', { name: 'Entrar a DORA' }).click();
    await expect(visita).toHaveURL(new RegExp(`${enlace}\\?sumarme=1$`));
    await expect(visita.getByText(`Te estás sumando a ${TITULO}`)).toBeVisible();
    await capturar(visita, 'tiktok-5-te-estas-sumando');
    await visita.getByRole('button', { name: 'Sí, me sumo' }).click();
    await expect(visita.getByRole('button', { name: 'Ya no voy' })).toBeVisible();

    // Con ella falta una menos, también para quien abre el enlace sin cuenta.
    const otra = await otraVisita.newPage();
    await otra.goto(enlace);
    await expect(otra.getByText('Falta 1', { exact: true })).toBeVisible();
    await capturar(visita, 'tiktok-6-falta-1');

    // Se suma alguien más y se arma: lo ven las dos.
    await sumar(4);
    await otra.reload();
    await expect(otra.getByText('¡Se armó!')).toBeVisible();
    await visita.reload();
    await expect(visita.getByText('Se armó').first()).toBeVisible();
    await capturar(visita, 'tiktok-7-se-armo');
    expect(contexto.pages(), 'todo pasa en la misma pestaña').toHaveLength(1);
  } finally {
    for (const c of [contexto, otraVisita]) await c.close();
    expect((await base.from('eventos').delete().eq('id', ganas!.id)).error).toBeNull();
    const { data: cuentas } = await base.auth.admin.listUsers({ perPage: 1000 });
    const cuenta = cuentas.users.find((u) => u.email === VEINTISIETE.correo);
    if (cuenta) expect((await base.auth.admin.deleteUser(cuenta.id)).error).toBeNull();
  }
});
