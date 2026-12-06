/**
 * RECORRIDO NOCHE VIVA (pedido de Adrián, 5 dic · a20261205diseno): cada pantalla que pasa al diseño
 * "Noche viva" deja aquí su captura a 390 px y su revisión de desborde.
 *   1/5 Cerca (s44-1): Dos tira unas ganas en una comunidad de Deporte; Uno abre Inicio y ve "Cerca"
 *   con esa tarjeta encendida (la luz de su interés en el borde).
 *   2/5 Mi semana (s44-2): Uno organiza unas ganas en esa comunidad y las ve en Mi semana, encendidas, bajo el título grande.
 *   3/5 Unas ganas (s44-3): Dos abre las ganas de Uno sin armar: la portada encendida, título grande, y "Yo también" de 44 px o más.
 *   4/5 Se armó (s44-4): unas ganas con las 5 personas de prueba apuntadas; Dos (que va) ve la portada más encendida,
 *   el punto de encuentro y quiénes van en vidrio; alguien sin sumarse (sin cuenta) sigue sin ver el punto de encuentro ni las señas.
 *   Al final, las ganas de prueba se cancelan: así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas, su lugar y su comunidad de prueba.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const enHoras = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

type Persona = (typeof PERSONAS)[number];

/** Unas ganas de prueba en la comunidad de Deporte 'redes-de-prueba' (quien organiza queda como miembro). Devuelve su id. */
async function tirarGanasDePrueba(organiza: Persona, titulo: string): Promise<string> {
  const base = baseLocal();
  const { data: perfil } = await base.from('perfiles').select('id').eq('nombre', organiza.nombre).limit(1).single();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: comunidad } = await base.from('comunidades').select('id').eq('slug', 'redes-de-prueba').maybeSingle();
  if (comunidad) {
    const fila = { comunidad_id: comunidad.id, perfil_id: perfil!.id };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo, modalidad: 'presencial', inicia_en: enHoras(30), cierra_en: enHoras(5), minimo: 5,
    duracion_min: 120, lugar_id: lugar!.id, organizador_id: perfil!.id, comunidad_id: comunidad?.id ?? null,
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  return ganas!.id;
}

const cancelar = async (id: string) => { await baseLocal().from('eventos').update({ cancelado: true }).eq('id', id); };

/** Encendida: la tarjeta lleva la luz de su interés en --c (nunca un botón). */
async function revisarEncendida(pagina: Page, titulo: RegExp) {
  const tarjeta = pagina.getByRole('link', { name: titulo }).first();
  await expect(tarjeta).toBeVisible();
  expect(await tarjeta.evaluate((t) => (t as HTMLElement).style.getPropertyValue('--c'))).not.toBe('');
}

async function capturar(pagina: Page, nombre: string) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });
  await sinDesborde(pagina);
}

test('Noche viva · 1/5 Cerca con la tarjeta encendida por interés', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const id = await tirarGanasDePrueba(DOS, 'Noche viva de prueba');
  const contexto = await browser.newContext({ storageState: sesionDe(UNO) });
  const uno = await contexto.newPage();
  try {
    await uno.goto('/inicio');
    await expect(uno.getByRole('heading', { name: 'Cerca', exact: true })).toBeVisible();
    await revisarEncendida(uno, /Noche viva de prueba/);
    await capturar(uno, 'cerca-noche-viva');
  } finally {
    await cancelar(id);
    await contexto.close();
  }
});

test('Noche viva · 2/5 Mi semana con sus encuentros encendidos', async ({ browser }) => {
  const [UNO] = PERSONAS;
  const id = await tirarGanasDePrueba(UNO, 'Mi semana viva de prueba');
  const contexto = await browser.newContext({ storageState: sesionDe(UNO) });
  const uno = await contexto.newPage();
  try {
    await uno.goto('/semana');
    await expect(uno.getByRole('heading', { name: 'Mi semana', exact: true })).toBeVisible();
    await expect(uno.getByRole('heading', { name: 'Por armarse', exact: true })).toBeVisible();
    await revisarEncendida(uno, /Mi semana viva de prueba/);
    await capturar(uno, 'semana-noche-viva');
  } finally {
    await cancelar(id);
    await contexto.close();
  }
});

test('Noche viva · 3/5 Unas ganas encendidas antes de armarse', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const id = await tirarGanasDePrueba(UNO, 'Unas ganas vivas de prueba');
  const contexto = await browser.newContext({ storageState: sesionDe(DOS) });
  const dos = await contexto.newPage();
  try {
    await dos.goto(`/eventos/${id}`);
    await expect(dos.getByRole('heading', { name: 'Unas ganas vivas de prueba' })).toBeVisible();
    const portada = dos.locator('section', { has: dos.getByRole('heading', { name: 'Unas ganas vivas de prueba' }) }).first();
    expect(await portada.evaluate((t) => (t as HTMLElement).style.getPropertyValue('--c'))).not.toBe('');
    await capturar(dos, 'ganas-noche-viva');
    const yoTambien = dos.getByRole('button', { name: 'Yo también' });
    expect((await yoTambien.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await yoTambien.click();
    await expect(dos.getByRole('button', { name: 'Te sumaste' })).toBeVisible();
  } finally {
    await cancelar(id);
    await contexto.close();
  }
});

test('Noche viva · 4/5 El "Se armó" de unas ganas', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const base = baseLocal();
  const id = await tirarGanasDePrueba(UNO, 'Ganas armadas de prueba');
  const punto = 'En la entrada, junto a la fuente';
  expect((await base.from('puntos_encuentro').insert({ evento_id: id, texto: punto })).error).toBeNull();
  const { data: perfiles } = await base.from('perfiles').select('id').in('nombre', PERSONAS.map((p) => p.nombre));
  for (const p of perfiles!) {
    const fila = { evento_id: id, perfil_id: p.id };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const contexto = await browser.newContext({ storageState: sesionDe(DOS) });
  const contextoNuevo = await browser.newContext();
  try {
    const dos = await contexto.newPage();
    await dos.goto(`/eventos/${id}`);
    const portada = dos.locator('section', { has: dos.getByRole('heading', { name: 'Ganas armadas de prueba' }) }).first();
    await expect(portada.getByText('Se armó', { exact: true })).toBeVisible();
    expect(await portada.evaluate((t) => (t as HTMLElement).style.getPropertyValue('--c'))).not.toBe('');
    await expect(dos.getByText(`Punto de encuentro: ${punto}`).first()).toBeVisible();
    await expect(dos.getByRole('list', { name: 'Quiénes van' })).toBeVisible();
    await capturar(dos, 'se-armo-noche-viva');

    const sinSumarse = await contextoNuevo.newPage();
    await sinSumarse.goto(`/eventos/${id}`);
    await expect(sinSumarse.getByText('Ganas armadas de prueba').first()).toBeVisible();
    await expect(sinSumarse.getByText(punto)).toHaveCount(0);
    await expect(sinSumarse.getByRole('list', { name: /Señas/ })).toHaveCount(0);
  } finally {
    await cancelar(id);
    await contexto.close();
    await contextoNuevo.close();
  }
});
