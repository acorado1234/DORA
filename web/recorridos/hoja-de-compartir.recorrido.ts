/**
 * RECORRIDO "COMPARTIR NATIVO" (s49-1): un solo botón "Compartir" que abre la hoja del teléfono.
 *   Con la hoja (navigator.share simulado, guarda lo que recibe): en unas ganas y en una comunidad la llama con
 *   título "DORA", el texto de siempre y el enlace de DORA aparte; no abre WhatsApp.
 *   Si Uno cierra la hoja (AbortError): no abre WhatsApp ni sale error.
 *   Sin hoja (navegador de escritorio): el mismo botón abre WhatsApp con el mensaje entero.
 *   Las ganas se crean en la base local y al final se cancelan. Capturas a 390 px sin desbordes.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO] = PERSONAS;
const TITULO = 'Pupusas y charla (prueba)';

type Compartido = { title?: string; text?: string; url?: string };
declare global {
  interface Window { compartidos: Compartido[]; cerrarHoja: boolean }
}

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });

/** Uno con una hoja de compartir de mentira: guarda lo que recibe; con cerrarHoja, responde como si la cerrara. */
async function unoConHoja(browser: Browser): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(UNO), viewport: { width: 390, height: 844 } });
  await contexto.addInitScript(() => {
    window.compartidos = [];
    window.cerrarHoja = false;
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (datos: Compartido) => {
        if (window.cerrarHoja) throw new DOMException('La persona cerró la hoja', 'AbortError');
        window.compartidos.push(datos);
      },
    });
  });
  return contexto.newPage();
}

test('Compartir nativo: la hoja del teléfono en ganas y comunidades; sin hoja, WhatsApp', async ({ browser }) => {
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: comunidad } = await base.from('comunidades').select('id, slug')
    .eq('tipo', 'abierta').neq('forma_de_entrar', 'invitacion').limit(1).single(); // "Invitar" sale aunque Uno no sea miembro
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre]);
  const idDeUno = perfiles!.find((f) => f.nombre === UNO.nombre)!.id as string;
  const horas = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

  const uno = await unoConHoja(browser);
  const ventanas: string[] = [];
  uno.context().on('page', (p) => ventanas.push(p.url()));
  let ganas: string | null = null;
  try {
    const { data, error } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', inicia_en: horas(30), cierra_en: horas(4), minimo: 5, duracion_min: 120,
      lugar_id: lugar!.id, organizador_id: idDeUno, comunidad_id: comunidad!.id,
    }).select('id').single();
    expect(error).toBeNull();
    ganas = data!.id as string;
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas).neq('revision', 'no_requiere')).error).toBeNull();

    // Unas ganas: "Compartir" abre la hoja con título DORA, el texto y el enlace aparte.
    await uno.goto(`/eventos/${ganas}`);
    const compartir = uno.getByRole('link', { name: 'Compartir', exact: true });
    await compartir.scrollIntoViewIfNeeded();
    await capturar(uno, 'hoja-de-compartir-ganas');
    await sinDesborde(uno);
    await compartir.click();
    await expect.poll(() => uno.evaluate(() => window.compartidos.length)).toBe(1);
    const enGanas = await uno.evaluate(() => window.compartidos[0]);
    expect(enGanas.title).toBe('DORA');
    expect(enGanas.text).toContain(TITULO);
    expect(enGanas.url).toContain(`/eventos/${ganas}`);
    expect(enGanas.text).not.toContain('://');

    // Una comunidad: "Invitar" usa la misma hoja.
    await uno.goto(`/comunidades/${comunidad!.slug}`);
    // Si es la primera vez que Uno la ve nacida, sale la celebración: se cierra como en los demás recorridos.
    await uno.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 3_000 }).catch(() => {});
    await uno.getByRole('link', { name: 'Invitar', exact: true }).click();
    await expect.poll(() => uno.evaluate(() => window.compartidos.length)).toBe(1);
    const enComunidad = await uno.evaluate(() => window.compartidos[0]);
    expect(enComunidad.title).toBe('DORA');
    expect(enComunidad.url).toContain(`/comunidades/${comunidad!.slug}`);
    await sinDesborde(uno);

    // Uno cierra la hoja: no se abre WhatsApp ni sale un error.
    await uno.goto(`/eventos/${ganas}`);
    await uno.evaluate(() => { window.cerrarHoja = true; });
    // Next deja siempre su anunciador de rutas con role="alert": se compara antes y después.
    const avisosAntes = await uno.getByRole('alert').count();
    await uno.getByRole('link', { name: 'Compartir', exact: true }).click();
    await uno.waitForTimeout(500);
    expect(ventanas, 'con la hoja nunca se abre otra ventana').toEqual([]);
    await expect(uno.getByRole('alert')).toHaveCount(avisosAntes);
    await expect(uno.getByText(/error|algo salió mal/i)).toHaveCount(0);

    // Sin hoja: el mismo botón abre WhatsApp con el mensaje entero (texto + enlace).
    const sinHoja = await (await browser.newContext({ storageState: sesionDe(UNO), viewport: { width: 390, height: 844 } })).newPage();
    await sinHoja.context().route('https://wa.me/**', (ruta) => ruta.fulfill({ body: 'WhatsApp de prueba' }));
    await sinHoja.goto(`/eventos/${ganas}`);
    const [whatsapp] = await Promise.all([
      sinHoja.context().waitForEvent('page'),
      sinHoja.getByRole('link', { name: 'Compartir', exact: true }).click(),
    ]);
    const mensaje = new URL(whatsapp.url()).searchParams.get('text') ?? '';
    expect(whatsapp.url()).toContain('https://wa.me/?text=');
    expect(mensaje).toContain(TITULO);
    expect(mensaje).toContain(`/eventos/${ganas}`);
    await sinHoja.context().close();
  } finally {
    if (ganas) await base.from('eventos').update({ cancelado: true }).eq('id', ganas);
    await uno.context().close();
  }
});
