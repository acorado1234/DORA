/**
 * RECORRIDO NOCHE VIVA (pedido de Adrián, 5 dic · a20261205diseno): cada pantalla que pasa al diseño
 * "Noche viva" deja aquí su captura a 390 px y su revisión de desborde.
 *   1/5 Cerca (s44-1): Dos tira unas ganas en una comunidad de Deporte; Uno abre Inicio y ve "Cerca"
 *   con esa tarjeta encendida (la luz de su interés en el borde).
 *   2/5 Mi semana (s44-2): Uno organiza unas ganas en esa comunidad y las ve en Mi semana, encendidas, bajo el título grande.
 *   3/5 Unas ganas (s44-3): Dos abre las ganas de Uno sin armar: la portada encendida, título grande, y "Yo también" de 44 px o más.
 *   4/5 Se armó (s44-4): unas ganas con las 5 personas de prueba apuntadas; Dos (que va) ve la portada más encendida,
 *   el punto de encuentro y quiénes van en vidrio; alguien sin sumarse (sin cuenta) sigue sin ver el punto de encuentro ni las señas.
 *   5/5 Tengo ganas de… (s44-5): Uno abre "+" y ve su comunidad de Deporte encendida bajo el título grande; en el formulario,
 *   "Publicar" queda a la vista arriba de la barra flotante, sin taparse.
 *   Al final, las ganas de prueba se cancelan: así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas, su lugar y su comunidad de prueba.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const enHoras = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

type Persona = (typeof PERSONAS)[number];

/** Deja a la persona como miembro de la comunidad de Deporte 'redes-de-prueba'. Devuelve su perfil y la comunidad (si existe). */
async function unirAComunidadDePrueba(persona: Persona) {
  const base = baseLocal();
  const { data: perfil } = await base.from('perfiles').select('id').eq('nombre', persona.nombre).limit(1).single();
  const { data: comunidad } = await base.from('comunidades').select('id').eq('slug', 'redes-de-prueba').maybeSingle();
  if (comunidad) {
    const fila = { comunidad_id: comunidad.id, perfil_id: perfil!.id };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  return { perfil, comunidad };
}

/** Unas ganas de prueba en la comunidad de Deporte 'redes-de-prueba' (quien organiza queda como miembro). Devuelve su id.
 *  Solo una comunidad que ya nació arma ganas (s62-1): antes, la comunidad nace con las 3 primeras personas de prueba. */
async function tirarGanasDePrueba(organiza: Persona, titulo: string): Promise<string> {
  const base = baseLocal();
  for (const persona of PERSONAS.slice(0, 3)) await unirAComunidadDePrueba(persona);
  const { perfil, comunidad } = await unirAComunidadDePrueba(organiza);
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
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

async function capturarSinDesborde(pagina: Page, nombre: string) {
  await capturar(pagina, nombre);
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
    await capturarSinDesborde(uno, 'cerca-noche-viva');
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
    await capturarSinDesborde(uno, 'semana-noche-viva');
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
    await capturarSinDesborde(dos, 'ganas-noche-viva');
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
    await capturarSinDesborde(dos, 'se-armo-noche-viva');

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

test('Noche viva · 5/5 "Tengo ganas de…" con la comunidad encendida y Publicar a la vista', async ({ browser }) => {
  const [UNO] = PERSONAS;
  await unirAComunidadDePrueba(UNO);
  const contexto = await browser.newContext({ storageState: sesionDe(UNO) });
  const uno = await contexto.newPage();
  try {
    await uno.goto('/ganas/nueva');
    await expect(uno.getByRole('heading', { name: '¿Con qué comunidad?' })).toBeVisible();
    const deporte = uno.getByRole('list', { name: 'Tus comunidades' }).locator('a[href*="redes-de-prueba"]');
    expect(await deporte.evaluate((t) => (t as HTMLElement).style.getPropertyValue('--c'))).not.toBe('');
    // El formulario, desde una comunidad que ya nació (la de Deporte puede no haber nacido todavía).
    await uno.getByRole('list', { name: 'Tus comunidades' }).locator('a[href$="/eventos/nuevo"]').first().click();
    await expect(uno.getByRole('heading', { name: '¿Qué te gustaría hacer?' })).toBeVisible();
    const publicar = uno.getByRole('button', { name: 'Publicar', exact: true });
    const barra = uno.getByRole('navigation', { name: 'Principal' });
    const [boton, nav] = [await publicar.boundingBox(), await barra.boundingBox()];
    expect(boton && nav && boton.y + boton.height <= nav.y, 'Publicar queda tapado por la barra').toBeTruthy();
    await capturarSinDesborde(uno, 'tengo-ganas-noche-viva');
  } finally {
    await contexto.close();
  }
});
