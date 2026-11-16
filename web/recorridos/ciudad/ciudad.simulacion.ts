/**
 * CIUDAD SIMULADA · la simulación: con DORA ya poblada por `poblar.ts`, cada agente abre la app
 * en su teléfono (390 px) y se mira lo mismo que vería una persona: Cerca, Mi semana, una comunidad
 * y unas ganas. Se juzga si "Cerca" le recomienda lo suyo y se escribe `informe.md` con capturas.
 *
 * No falla por gustos: falla solo si algo se rompe (pantalla de error o que se desborde de lado).
 * Lo demás (recomendaciones flojas, pantallas vacías) va al informe como hallazgo.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AGENTES, RECIEN_LLEGADA, type Agente } from './agentes';
import { ARCHIVO_POBLAR, CARPETA_CIUDAD, sesionDeAgente, type GanasCreada, type Poblado } from './poblar';

test.describe.configure({ mode: 'serial' });

/** Quiénes se miran a fondo: uno por cada tipo de situación de la ciudad. */
const MIRADOS: { agente: Agente; porque: string }[] = [
  { agente: AGENTES[0], porque: 'creó una comunidad activa (ajedrez) y está en otras' },
  { agente: AGENTES[2], porque: 'deporte en Zona 15, una sola comunidad' },
  { agente: AGENTES[4], porque: 'música en Zona 1, comunidad pequeña' },
  { agente: AGENTES[12], porque: 'arte en Antigua: su comunidad no tiene ganas' },
  { agente: AGENTES[16], porque: 'idiomas: no hay ninguna comunidad de su interés' },
  { agente: AGENTES[18], porque: 'voluntariado en Zona 7: nada de lo suyo en la ciudad' },
  { agente: RECIEN_LLEGADA, porque: 'acaba de llegar: intereses y zona, nada más' },
];

const informe: string[] = [];
let numeroCaptura = 0;
let poblado: Poblado;

async function capturar(pagina: Page, nombre: string): Promise<string> {
  numeroCaptura += 1;
  const archivo = `${String(numeroCaptura).padStart(2, '0')}-${nombre}.png`;
  await pagina.screenshot({ path: path.join(CARPETA_CIUDAD, archivo), fullPage: true });
  return archivo;
}

/** Abre una pantalla y revisa lo mínimo: carga sin error y no se sale de lado. */
async function mirar(pagina: Page, url: string) {
  await pagina.goto(url);
  await pagina.waitForLoadState('networkidle');
  await expect(pagina.getByText('Esto no cargó')).toHaveCount(0);
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, `${url} se desborda de lado`).toBeLessThanOrEqual(390);
}

async function abrirComo(browser: Browser, a: Agente): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDeAgente(a) });
  return contexto.newPage();
}

/** Las ganas que muestra Cerca, en el orden en que salen. */
async function ganasEnCerca(pagina: Page): Promise<GanasCreada[]> {
  const enlaces = await pagina.locator('section[aria-label="Cerca"] a[href^="/eventos/"]').evaluateAll(
    (as) => as.map((a) => (a.getAttribute('href') ?? '').split('/').pop() ?? ''),
  );
  const unicos = [...new Set(enlaces)];
  return unicos.map((id) => poblado.ganas.find((g) => g.id === id)).filter((g): g is GanasCreada => !!g);
}

/** ¿Le toca? Es de una comunidad suya o de uno de sus intereses. */
function leToca(a: Agente, g: GanasCreada): boolean {
  const indice = AGENTES.findIndex((x) => x.numero === a.numero);
  const suya = poblado.comunidades.some((c) => c.nombre === g.comunidad && c.miembros.includes(indice));
  return suya || a.intereses.includes(g.area);
}

test.beforeAll(async () => {
  poblado = JSON.parse(await readFile(ARCHIVO_POBLAR, 'utf8'));
  const fallidos = poblado.pasos.filter((p) => !p.ok);
  informe.push(
    '# Ciudad simulada de DORA',
    '',
    `${AGENTES.length + 1} agentes de prueba, ${poblado.comunidades.length} comunidades y ${poblado.ganas.length} ganas, en una base de mentira.`,
    '',
    '## Lo que los agentes intentaron hacer',
    `- ${poblado.pasos.length - fallidos.length} de ${poblado.pasos.length} acciones salieron bien.`,
    ...fallidos.map((p) => `- ❌ ${p.quien} no pudo ${p.que}: ${p.detalle}`),
    '',
    '## Las ganas de la ciudad',
    ...poblado.ganas.map((g) => `- ${g.titulo} · ${g.zona ?? 'en línea'} · ${g.apuntados}/${g.minimo}${g.apuntados >= g.minimo ? ' · se armó' : ''}`),
    '',
    '## Lo que ve cada agente',
  );
});

for (const { agente, porque } of MIRADOS) {
  test(`${agente.nombre}: ${porque}`, async ({ browser }) => {
    const pagina = await abrirComo(browser, agente);
    const corto = agente.nombre.split(' ')[0].toLowerCase();

    await mirar(pagina, '/inicio');
    const cerca = await ganasEnCerca(pagina);
    const fotoCerca = await capturar(pagina, `${corto}-cerca`);
    const primeras = cerca.slice(0, 5);
    const lesTocan = primeras.filter((g) => leToca(agente, g)).length;
    const deSuZona = primeras.filter((g) => g.zona === agente.zona).length;
    const posibles = poblado.ganas.filter((g) => leToca(agente, g) && !g.yaEstan.includes(agente.numero)).length;
    const enSuSemana = poblado.ganas.filter((g) => g.yaEstan.includes(agente.numero)).length;

    await mirar(pagina, '/semana');
    const fotoSemana = await capturar(pagina, `${corto}-mi-semana`);

    const suya = poblado.comunidades.find((c) => c.miembros.includes(AGENTES.findIndex((x) => x.numero === agente.numero)));
    let fotoComunidad = '';
    if (suya) {
      await mirar(pagina, `/comunidades/${suya.slug}`);
      fotoComunidad = await capturar(pagina, `${corto}-comunidad`);
    } else {
      await mirar(pagina, '/comunidades');
      fotoComunidad = await capturar(pagina, `${corto}-explorar-comunidades`);
    }

    let fotoGanas = '';
    if (cerca[0]) {
      await mirar(pagina, `/eventos/${cerca[0].id}`);
      fotoGanas = await capturar(pagina, `${corto}-ganas`);
    }

    informe.push(
      '',
      `### ${agente.nombre} · ${agente.zona} · le mueve: ${agente.intereses.join(', ')}`,
      `_${porque}_`,
      `- Cerca le muestra ${cerca.length} ganas. De las primeras ${primeras.length}, ${lesTocan} son de lo suyo y ${deSuZona} de su zona. Le podrían tocar ${posibles} más de lo suyo (sin contar las ${enSuSemana} que ya tiene en Mi semana).`,
      ...primeras.map((g, i) => `  ${i + 1}. ${g.titulo} (${g.zona ?? 'en línea'})${leToca(agente, g) ? ' ✓ lo suyo' : ''}`),
      cerca.length === 0 ? '- ⚠️ Cerca está vacío para esta persona.' : '',
      posibles > 0 && primeras.length > 0 && lesTocan === 0 ? '- ⚠️ Hay ganas de lo suyo, pero no le salen arriba.' : '',
      `- Capturas: ${[fotoCerca, fotoSemana, fotoComunidad, fotoGanas].filter(Boolean).join(', ')}`,
    );
  });
}

test.afterAll(async () => {
  await writeFile(path.join(CARPETA_CIUDAD, 'informe.md'), informe.filter((l) => l !== '').join('\n').replace(/\n(#+ )/g, '\n\n$1') + '\n');
});
