/**
 * RECORRIDO "TODO EN TU CALENDARIO" (s39-1): el archivo al que se suscribe el teléfono.
 *   Uno pide su clave (como lo hará Mi semana en s39-2) y el teléfono, sin sesión, baja
 *   /calendario/<clave>.ics: 200, text/calendar, un VCALENDAR "DORA". Una clave inventada = 404;
 *   la vieja, después de cambiarla, también. Corre después de dora.recorrido.ts (orden alfabético).
 */
import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import { CONTRASENA, leerEntorno, PERSONAS } from './personas';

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
