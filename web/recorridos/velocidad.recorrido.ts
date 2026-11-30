/**
 * RECORRIDO DE VELOCIDAD: cuánto espera una persona con sesión, en un teléfono con 4G y CPU lenta.
 *   Red 4G simulada (~9 Mbps, 170 ms) y CPU 4 veces más lenta. Dos (con sesión) abre una página de ganas,
 *   toca "Yo también", y abre Mi semana y Cerca. Se mide:
 *   - contenido: desde que pide la página hasta que se ve lo real (ningún esqueleto de carga y el texto esperado);
 *   - toque: desde que toca "Yo también" hasta que el botón responde (cambia o se apaga).
 * Escribe la tabla en el resumen del CI y falla si algo pasa del presupuesto (con ruido de CI):
 *   2.5 s de contenido y 300 ms al toque. La meta real es 1.5 s y 100 ms.
 * Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas y su lugar de prueba.
 * Para comprobar que falla: DORA_PRESUPUESTO_CONTENIDO_MS=1 npm run recorridos -- velocidad
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { appendFile } from 'node:fs/promises';
import { baseLocal, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const PRESUPUESTO = {
  contenido: Number(process.env.DORA_PRESUPUESTO_CONTENIDO_MS ?? 2_500),
  toque: Number(process.env.DORA_PRESUPUESTO_TOQUE_MS ?? 300),
};
const META = { contenido: 1_500, toque: 100 };

/** 4G de teléfono: ~9 Mbps de bajada, ~1.5 Mbps de subida y 170 ms de latencia. */
const RED_4G = { offline: false, latency: 170, downloadThroughput: (9_000_000 / 8), uploadThroughput: (1_500_000 / 8) };
const CPU_LENTA = 4;

type Medida = { que: string; tipo: keyof typeof PRESUPUESTO; ms: number };

async function ponerTelefonoLento(pagina: Page) {
  const cdp = await pagina.context().newCDPSession(pagina);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', RED_4G);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_LENTA });
}

/** Abre la página y cuenta hasta que se ve el contenido real: lo esperado y ningún esqueleto. */
async function medirContenido(pagina: Page, ruta: string, loReal: (p: Page) => Locator): Promise<number> {
  const inicio = Date.now();
  await pagina.goto(ruta, { waitUntil: 'commit' });
  await expect(loReal(pagina).first()).toBeVisible();
  await expect(pagina.locator('[data-esqueleto]')).toHaveCount(0);
  return Date.now() - inicio;
}

/** Toca "Yo también" y mide, dentro del teléfono, cuánto tarda el botón en responder. */
async function medirToque(pagina: Page): Promise<number> {
  await pagina.waitForLoadState('networkidle'); // hidratada: si no, el toque sería un envío de formulario común
  const respuesta = pagina.evaluate(() => new Promise<number>((listo) => {
    const boton = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Yo también');
    if (!boton) return listo(-1);
    let tocado = 0;
    const respondio = () => !boton.isConnected || boton.disabled || boton.textContent?.trim() !== 'Yo también';
    const observador = new MutationObserver(() => {
      if (tocado && respondio()) { observador.disconnect(); listo(performance.now() - tocado); }
    });
    observador.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    boton.addEventListener('click', () => { tocado = performance.now(); }, { capture: true, once: true });
  }));
  await pagina.getByRole('button', { name: 'Yo también' }).click();
  const ms = await respuesta;
  expect(ms, 'no se encontró el botón "Yo también"').toBeGreaterThanOrEqual(0);
  await expect(pagina.getByRole('button', { name: 'Yo también' })).toHaveCount(0);
  return Math.round(ms);
}

function tablaDeVelocidad(medidas: Medida[]): string {
  const filas = medidas.map(({ que, tipo, ms }) =>
    `| ${que} | ${ms} ms | ${PRESUPUESTO[tipo]} ms | ${META[tipo]} ms | ${ms <= PRESUPUESTO[tipo] ? '✓' : '✗ se pasa'} |`);
  return [
    '### Velocidad (4G simulada, CPU 4x más lenta, con sesión)',
    '| Qué | Tardó | Presupuesto CI | Meta | |',
    '|---|---|---|---|---|',
    ...filas,
    '',
  ].join('\n');
}

async function crearGanasDePrueba(): Promise<string> {
  const base = baseLocal();
  const [UNO] = PERSONAS;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const { data: uno } = await base.from('perfiles').select('id').eq('nombre', UNO.nombre).single();
  const horas = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Velocidad de prueba', modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(47), minimo: 5,
    lugar_id: lugar!.id, organizador_id: uno!.id,
  }).select('id').single();
  expect(error).toBeNull();
  // Si quedó en revisión, la aprueba el equipo (como en el recorrido principal).
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  return ganas!.id;
}

test('velocidad · con sesión en 4G: contenido de ganas, Mi semana y Cerca, y el toque de "Yo también"', async ({ browser }) => {
  const ganasId = await crearGanasDePrueba();
  const contexto = await browser.newContext({ storageState: sesionDe(PERSONAS[1]) });
  const pagina = await contexto.newPage();
  // Una visita normal antes, como quien ya abrió DORA hoy: el servidor y el navegador ya arrancaron.
  for (const ruta of [`/eventos/${ganasId}`, '/semana', '/inicio']) await pagina.goto(ruta);
  await ponerTelefonoLento(pagina);

  const medidas: Medida[] = [];
  medidas.push({ que: 'Página de ganas', tipo: 'contenido', ms: await medirContenido(pagina, `/eventos/${ganasId}`, (p) => p.getByText('Velocidad de prueba')) });
  medidas.push({ que: 'Toque en "Yo también"', tipo: 'toque', ms: await medirToque(pagina) });
  medidas.push({ que: 'Mi semana', tipo: 'contenido', ms: await medirContenido(pagina, '/semana', (p) => p.getByText('Velocidad de prueba')) });
  medidas.push({ que: 'Cerca', tipo: 'contenido', ms: await medirContenido(pagina, '/inicio', (p) => p.getByRole('heading', { name: 'Cerca', level: 1 })) });
  await contexto.close();

  const tabla = tablaDeVelocidad(medidas);
  console.log(tabla);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, tabla);
  for (const { que, tipo, ms } of medidas) {
    expect.soft(ms, `${que} tardó ${ms} ms (presupuesto ${PRESUPUESTO[tipo]} ms)`).toBeLessThanOrEqual(PRESUPUESTO[tipo]);
  }
});
