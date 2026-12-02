/**
 * RECORRIDO "ME QUIERO IR" (s30-2): en un encuentro en persona, mientras pasa, quien está apuntada ve un enlace chico.
 *   10 min después de la hora: Dos abre la hoja (frase, contacto de confianza por WhatsApp, 110) y toca "Me voy, todo bien";
 *   queda guardado en privado y, al recargar, le toca "¿Ya estás en casa?" (s30-3). Uno (organiza) no ve nada de la salida
 *   de Dos ni esa pregunta. Cinco (admin) ve la salida en /admin/cuidado solo con el primer nombre; Uno entra ahí y no ve
 *   nada. 3 h antes nadie ve el enlace.
 *   La hora se simula moviendo inicia_en. Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 *   Mientras corre, aparta (cancela) los encuentros de las 3 h alrededor y al final los devuelve como estaban.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe, type Persona } from './personas';

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  return contexto.newPage();
}

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const enMinutos = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

test('Me quiero ir · enlace chico, hoja con 3 opciones y salida privada', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const base = baseLocal();
  const { data: lugar, error: errorLugar } = await base.from('lugares').insert({
    nombre: 'Parque para irse de prueba', tipo: 'municipal', direccion: 'Avenida de prueba 3-20, Zona 1', zona: 'Zona 1',
    latitud: 14.6349, longitud: -90.5069,
  }).select('id').single();
  expect(errorLugar).toBeNull();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Caminata para irse', modalidad: 'presencial', inicia_en: enMinutos(48 * 60), cierra_en: enMinutos(23 * 60), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of PERSONAS) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p), confirmado_en: new Date().toISOString() };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
  }
  const moverA = async (minutos: number) => {
    const inicia = Date.now() + minutos * 60_000;
    const cambio = { inicia_en: new Date(inicia).toISOString(), cierra_en: new Date(inicia - 24 * 3_600_000).toISOString() };
    expect((await base.from('eventos').update(cambio).eq('id', ganas!.id)).error).toBeNull();
  };
  await moverA(-10);
  const { data: cercanos } = await base.from('eventos').select('id').eq('cancelado', false).neq('id', ganas!.id)
    .gte('inicia_en', enMinutos(-180)).lte('inicia_en', enMinutos(180));
  const apartados = (cercanos ?? []).map((e) => e.id);
  if (apartados.length > 0) expect((await base.from('eventos').update({ cancelado: true }).in('id', apartados)).error).toBeNull();

  const enlace = (pagina: Page) => pagina.getByRole('button', { name: 'Me quiero ir', exact: true });
  const hoja = (pagina: Page) => pagina.getByRole('region', { name: 'Me quiero ir' });
  const [uno, dos] = await Promise.all([UNO, DOS].map((p) => abrirComo(browser, p)));
  const url = `/eventos/${ganas!.id}`;
  try {
    // Dos: el enlace abre la hoja con la frase, el contacto de confianza y el 110.
    await dos.goto(url);
    await enlace(dos).click();
    await expect(hoja(dos).getByText('Te podés ir cuando quieras. Un encuentro nunca se le debe a nadie.')).toBeVisible();
    await expect(hoja(dos).getByRole('link', { name: 'Avisar a mi contacto de confianza' })).toHaveAttribute('href', /wa\.me/);
    await expect(hoja(dos).getByRole('link', { name: 'Es una emergencia' })).toHaveAttribute('href', 'tel:110');
    await expect(hoja(dos).getByText('DORA no es un servicio de emergencia: llamá al 110.')).toBeVisible();
    await expect(hoja(dos).getByRole('textbox')).toHaveCount(0);
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'me-quiero-ir-1-hoja.png'), fullPage: true });
    await sinDesborde(dos);

    // "Me voy, todo bien": queda guardado y la hoja se cierra con una frase tranquila.
    await hoja(dos).getByRole('button', { name: 'Me voy, todo bien' }).click();
    await expect(dos.getByText('Avisaste que te fuiste. Nadie del grupo se entera. Andá con calma.')).toBeVisible();
    await expect(enlace(dos)).toHaveCount(0);
    const { count } = await base.from('salidas_tempranas').select('perfil_id', { count: 'exact', head: true })
      .eq('evento_id', ganas!.id).eq('perfil_id', idDe(DOS));
    expect(count).toBe(1);
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'me-quiero-ir-2-listo.png'), fullPage: true });

    // Ya se fue: aunque el encuentro sigue, a Dos le toca "¿Ya estás en casa?" desde la hora en que se fue.
    await dos.reload();
    await expect(dos.getByRole('form', { name: '¿Ya estás en casa?' })).toBeVisible();
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'me-quiero-ir-3-ya-en-casa.png'), fullPage: true });
    await sinDesborde(dos);

    // Uno (organiza): no ve nada de la salida de Dos, y a él no le toca la pregunta (no se fue).
    await uno.goto(url);
    await expect(uno.getByRole('heading', { name: 'Caminata para irse' })).toBeVisible();
    await expect(uno.getByRole('form', { name: '¿Ya estás en casa?' })).toHaveCount(0);
    await expect(uno.getByText(/te fuiste|se fue/)).toHaveCount(0);

    // /admin/cuidado: el equipo (Cinco, admin por un rato) ve la salida de Dos; Uno (organiza, no admin) no ve nada.
    const CINCO = PERSONAS[4];
    expect((await base.from('admins').insert({ perfil_id: idDe(CINCO) })).error).toBeNull();
    const cinco = await abrirComo(browser, CINCO);
    try {
      await cinco.goto('/admin/cuidado');
      const salidas = cinco.getByRole('list', { name: 'Se fueron temprano' });
      const fila = salidas.getByRole('listitem').filter({ hasText: 'Caminata para irse' });
      await expect(fila).toBeVisible();
      await expect(fila.getByText(/Se fue .* antes del final/)).toBeVisible();
      await expect(fila).toContainText('Prueba');
      await expect(fila).not.toContainText(DOS.nombre); // "Prueba Dos": nunca el nombre completo
      await cinco.screenshot({ path: path.join(CARPETA_CAPTURAS, 'me-quiero-ir-4-cuidado.png'), fullPage: true });
      await sinDesborde(cinco);
    } finally {
      await cinco.context().close();
      await base.from('admins').delete().eq('perfil_id', idDe(CINCO));
    }
    await uno.goto('/admin/cuidado');
    await expect(uno.getByRole('list', { name: 'Se fueron temprano' })).toHaveCount(0);
    await expect(uno.getByText('Caminata para irse')).toHaveCount(0);

    // 3 h antes: la ventana no está abierta, no hay enlace.
    await moverA(180);
    await uno.goto(url);
    await expect(uno.getByRole('heading', { name: 'Caminata para irse' })).toBeVisible();
    await expect(enlace(uno)).toHaveCount(0);
  } finally {
    await Promise.all([uno, dos].map((p) => p.context().close()));
    await base.from('eventos').update({ cancelado: true }).eq('id', ganas!.id);
    if (apartados.length > 0) await base.from('eventos').update({ cancelado: false }).in('id', apartados);
  }
});
