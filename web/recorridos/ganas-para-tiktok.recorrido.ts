/**
 * RECORRIDO "UNAS GANAS LISTAS PARA TIKTOK" (t02): alguien sin cuenta abre el enlace de la bio en el navegador de TikTok.
 *   Ve "Faltan 4" grande y "Yo también" a la vista sin desplazar; tocarlo lleva a entrar en la misma pestaña.
 *   Con 5 dice "¡Se armó!". La imagen del enlace responde; para unas canceladas es la general, sin datos
 *   (que las de estudiantes tampoco salen lo prueba supabase/pruebas/seguridad.test.ts).
 *   Crea sus propias ganas y las borra al final.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const NAVEGADOR_DE_TIKTOK = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_35.1.0 BytedanceWebview/d8a21c6';
const TITULO = 'Fútbol para TikTok de prueba';

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`) });

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

/** Pide la imagen como lo hace WhatsApp: con la dirección que trae la página en og:image. */
async function imagenDelEnlace(pagina: Page, enlace: string): Promise<Buffer> {
  await pagina.goto(enlace);
  const direccion = new URL((await pagina.locator('meta[property="og:image"]').first().getAttribute('content'))!);
  expect(direccion.pathname).toContain(`${enlace}/opengraph-image`);
  const respuesta = await pagina.request.get(direccion.pathname + direccion.search);
  expect(respuesta.status()).toBe(200);
  expect(respuesta.headers()['content-type']).toContain('image/png');
  return respuesta.body();
}

test('Ganas para TikTok · contador grande, "Yo también" a la vista e imagen del enlace', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (n: number) => perfiles!.find((p) => p.nombre === PERSONAS[n].nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const creadas: string[] = [];

  async function tirarGanas(extra: Record<string, unknown> = {}): Promise<string> {
    const { data, error } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(96), cierra_en: enHoras(48), minimo: 5, organizador_id: idDe(0), ...extra,
    }).select('id').single();
    expect(error).toBeNull();
    creadas.push(data!.id);
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', data!.id).neq('revision', 'no_requiere')).error).toBeNull();
    return data!.id;
  }

  const contexto = await browser.newContext({ userAgent: NAVEGADOR_DE_TIKTOK });
  try {
    const abiertas = await tirarGanas();
    const visita = await contexto.newPage();
    await visita.goto(`/eventos/${abiertas}`);
    await expect(visita.getByText(/^Faltan? \d$/)).toBeInViewport();
    await expect(visita.getByRole('heading', { name: TITULO })).toBeInViewport();
    await expect(visita.getByRole('button', { name: 'Yo también' })).toBeInViewport({ ratio: 1 });
    await capturar(visita, 'tiktok-faltan');
    await sinDesborde(visita);

    const general = await imagenDelEnlace(visita, `/eventos/${await tirarGanas({ cancelado: true })}`);
    const conDatos = await imagenDelEnlace(visita, `/eventos/${abiertas}`);
    expect(conDatos.equals(general)).toBe(false);

    for (const n of [0, 1, 2, 3, 4]) {
      expect((await base.from('inscripciones').upsert({ evento_id: abiertas, perfil_id: idDe(n) }, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    await visita.goto(`/eventos/${abiertas}`);
    await expect(visita.getByText('¡Se armó!')).toBeInViewport();
    await capturar(visita, 'tiktok-se-armo');
    await sinDesborde(visita);

    await visita.getByRole('button', { name: 'Yo también' }).click();
    await expect(visita).toHaveURL(/\/entrar\?para=ganas$/);
    expect(contexto.pages()).toHaveLength(1);
  } finally {
    await contexto.close();
    for (const id of creadas) expect((await base.from('eventos').delete().eq('id', id)).error).toBeNull();
  }
});
