/**
 * RECORRIDO "TODO EN TU CALENDARIO" (s39-1): el archivo al que se suscribe el teléfono.
 *   Uno pide su clave (como lo hará Mi semana en s39-2) y el teléfono, sin sesión, baja
 *   /calendario/<clave>.ics: 200, text/calendar, un VCALENDAR "DORA". Una clave inventada = 404;
 *   la vieja, después de cambiarla, también. Corre después de dora.recorrido.ts (orden alfabético).
 * Y la pantalla (s39-2): en Mi semana, Uno (con 2 o más "Yo también") ve "Todo en tu calendario" con
 *   "Agregar" (webcal://) y "Cambiar enlace" (el viejo queda en 404); quien lleva 0–1 no lo ve.
 */
import { createClient } from '@supabase/supabase-js';
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, CONTRASENA, leerEntorno, PERSONAS, sesionDe } from './personas';

const [UNO] = PERSONAS;

/** Uno entra a la base local con su contraseña de prueba, como la app. */
async function sesionDeUno() {
  const { url, clave } = leerEntorno();
  const supabase = createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.auth.signInWithPassword({ email: UNO.correo, password: CONTRASENA });
  expect(error, 'Uno no pudo entrar').toBeNull();
  return supabase;
}

test('el calendario suscrito: la clave sirve sin sesión y la inventada o vieja da 404', async ({ request }) => {
  const supabase = await sesionDeUno();
  const { data: clave, error } = await supabase.rpc('mi_clave_calendario');
  expect(error).toBeNull();
  expect(clave).toMatch(/^[0-9a-f]{64}$/);

  const respuesta = await request.get(`/calendario/${clave}.ics`);
  expect(respuesta.status()).toBe(200);
  expect(respuesta.headers()['content-type']).toContain('text/calendar');
  const ics = await respuesta.text();
  expect(ics).toContain('BEGIN:VCALENDAR');
  expect(ics).toContain('X-WR-CALNAME:DORA');
  if (ics.includes('BEGIN:VEVENT')) expect(ics).toContain('Confirmá en DORA');

  expect((await request.get(`/calendario/${'0'.repeat(64)}.ics`)).status()).toBe(404);
  expect((await request.get('/calendario/inventada.ics')).status()).toBe(404);

  const { data: nueva } = await supabase.rpc('cambiar_clave_calendario');
  expect(nueva).not.toBe(clave);
  expect((await request.get(`/calendario/${clave}.ics`)).status()).toBe(404);
  expect((await request.get(`/calendario/${nueva}`)).status()).toBe(200);
});

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const enHoras = (horas: number) => new Date(Date.now() + horas * 3_600_000).toISOString();

test('Mi semana · "Todo en tu calendario" desde el 2.º "Yo también", con "Agregar" y "Cambiar enlace"', async ({ browser, request }) => {
  const [UNO, DOS] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (nombre: string) => perfiles!.find((p) => p.nombre === nombre)!.id as string;
  const { data: lugar } = await base.from('lugares').insert({
    nombre: 'Parque del calendario de prueba', tipo: 'municipal', direccion: 'Avenida de prueba 6-20, Zona 1', zona: 'Zona 1',
    latitud: 14.6349, longitud: -90.5069,
  }).select('id').single();
  const ids: string[] = [];
  for (const horas of [48, 72]) {
    const { data: ganas, error } = await base.from('eventos').insert({
      titulo: `Calendario de prueba ${horas}`, modalidad: 'presencial', inicia_en: enHoras(horas), cierra_en: enHoras(horas - 24),
      minimo: 5, lugar_id: lugar!.id, organizador_id: idDe(DOS.nombre),
    }).select('id').single();
    expect(error).toBeNull();
    ids.push(ganas!.id);
    const fila = { evento_id: ganas!.id, perfil_id: idDe(UNO.nombre) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
  }

  const renglon = (pagina: Page) => pagina.getByRole('region', { name: 'Todo en tu calendario' });
  const uno = await (await browser.newContext({ storageState: sesionDe(UNO) })).newPage();
  try {
    await uno.goto('/semana');
    const agregar = renglon(uno).getByRole('link', { name: 'Agregar' });
    await expect(agregar).toHaveAttribute('href', /^webcal:\/\/.+\/calendario\/[0-9a-f]{64}\.ics$/);
    await expect(renglon(uno).getByText('Es tuyo: no lo compartás.')).toBeVisible();
    const viejo = (await agregar.getAttribute('href'))!.replace(/^webcal:\/\/[^/]+/, '');
    expect((await request.get(viejo)).status()).toBe(200);
    await renglon(uno).scrollIntoViewIfNeeded();
    await uno.screenshot({ path: path.join(CARPETA_CAPTURAS, 'todo-en-calendario.png'), fullPage: true });
    await sinDesborde(uno);

    await renglon(uno).getByRole('button', { name: 'Cambiar enlace' }).click();
    await expect(renglon(uno).getByText('el enlace viejo ya no sirve')).toBeVisible();
    await expect(agregar).not.toHaveAttribute('href', new RegExp(viejo.replace(/\./g, '\\.') + '$'));
    expect((await request.get(viejo)).status()).toBe(404);
  } finally {
    await uno.context().close();
    await base.from('eventos').update({ cancelado: true }).in('id', ids);
  }

  // Quien lleva 0 o 1 "Yo también" no lo ve (si alguna persona de prueba está así a esta altura).
  for (const p of PERSONAS) {
    const { count } = await base.from('inscripciones').select('evento_id', { count: 'exact', head: true }).eq('perfil_id', idDe(p.nombre));
    if ((count ?? 0) >= 2) continue;
    const pagina = await (await browser.newContext({ storageState: sesionDe(p) })).newPage();
    await pagina.goto('/semana');
    await expect(pagina.getByRole('heading', { name: 'Mi semana' })).toBeVisible();
    await expect(renglon(pagina)).toHaveCount(0);
    await pagina.context().close();
    break;
  }
});
