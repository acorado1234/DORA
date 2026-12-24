/**
 * RECORRIDO "SEGUÍ MI ENCUENTRO" (s66-2): Dos va a un encuentro en persona que está pasando. Toca "Avisar a alguien
 * de confianza": se abre el WhatsApp de siempre con "Seguí cómo voy acá: <enlace>". Ese enlace se abre sin sesión y
 * muestra los tres estados (no llegó, llegó, en casa). Tras "Dejar de compartir", el mismo enlace ya no está activo.
 *   WhatsApp no se abre de verdad: la prueba atrapa la ida a wa.me y lee el mensaje.
 *   La hora se simula con inicia_en (se apunta a todas a 2 días y después se mueve a la hora); mientras corre aparta los encuentros de las 3 h alrededor y al final los devuelve.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe, type Persona } from './personas';

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  return contexto.newPage();
}

const enMinutos = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

/** Toca el botón y devuelve el texto del WhatsApp que se iba a abrir. */
async function mensajeDeWhatsApp(pagina: Page, boton: string): Promise<string> {
  await pagina.context().route('https://wa.me/**', (r) => r.fulfill({ contentType: 'text/html', body: 'WhatsApp' }));
  const ida = pagina.waitForRequest((r) => r.url().startsWith('https://wa.me/'));
  await pagina.getByRole('button', { name: boton, exact: true }).click();
  return new URL((await ida).url()).searchParams.get('text') ?? '';
}

test('Seguí mi encuentro · el enlace muestra los tres estados y deja de servir al dejar de compartir', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const base = baseLocal();
  const { data: lugar, error: errorLugar } = await base.from('lugares').insert({
    nombre: 'Parque para seguir de prueba', tipo: 'municipal', direccion: 'Avenida de prueba 5-10, Zona 1', zona: 'Zona 1',
    latitud: 14.6349, longitud: -90.5069,
  }).select('id').single();
  expect(errorLugar).toBeNull();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  // Se crea a 2 días (para poder apuntar a todas) y después se mueve a 10 min después de la hora.
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Caminata para seguir', modalidad: 'presencial', inicia_en: enMinutos(48 * 60), cierra_en: enMinutos(23 * 60),
    minimo: 5, lugar_id: lugar!.id, organizador_id: idDe(UNO),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of PERSONAS) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p), confirmado_en: new Date().toISOString() };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
  }
  const inicia = Date.now() - 10 * 60_000;
  const aLaHora = { inicia_en: new Date(inicia).toISOString(), cierra_en: new Date(inicia - 24 * 3_600_000).toISOString() };
  expect((await base.from('eventos').update(aLaHora).eq('id', ganas!.id)).error).toBeNull();
  const { data: cercanos } = await base.from('eventos').select('id').eq('cancelado', false).neq('id', ganas!.id)
    .gte('inicia_en', enMinutos(-180)).lte('inicia_en', enMinutos(180));
  const apartados = (cercanos ?? []).map((e) => e.id);
  if (apartados.length > 0) expect((await base.from('eventos').update({ cancelado: true }).in('id', apartados)).error).toBeNull();

  const dos = await abrirComo(browser, DOS);
  const sinCuenta = await (await browser.newContext()).newPage();
  try {
    // Dos avisa: el mismo mensaje de siempre, con el enlace al final.
    await dos.goto(`/eventos/${ganas!.id}`);
    const texto = await mensajeDeWhatsApp(dos, 'Avisar a alguien de confianza');
    expect(texto).toContain('Voy a Caminata para seguir (DORA)');
    const enlace = texto.match(/Seguí cómo voy acá: (\S+\/sigo\/[0-9a-f]{64})$/)?.[1];
    expect(enlace).toBeTruthy();
    const ruta = new URL(enlace!).pathname;

    // Sin cuenta: primer nombre e inicial, el lugar público y "Todavía no llegó". Nada de los demás ni de su seña.
    await sinCuenta.goto(ruta);
    await expect(sinCuenta.getByRole('heading', { name: 'Caminata para seguir' })).toBeVisible();
    await expect(sinCuenta.getByText('Prueba D. te compartió su encuentro')).toBeVisible();
    await expect(sinCuenta.getByText('Parque para seguir de prueba, Avenida de prueba 5-10, Zona 1')).toBeVisible();
    await expect(sinCuenta.getByText('Todavía no llegó', { exact: true })).toBeVisible();
    await expect(sinCuenta.getByText('Todavía no confirmó que llegó a casa. Escribile o llamale.')).toBeVisible();
    await expect(sinCuenta.getByText(/DORA no es un servicio de emergencia/)).toBeVisible();
    await expect(sinCuenta.getByText(/Prueba Uno|Prueba Tres|seña|punto de encuentro/i)).toHaveCount(0);
    await capturar(sinCuenta, 'segui-mi-encuentro-1-no-llego');
    await sinDesborde(sinCuenta);

    // Llegó.
    expect((await base.from('llegadas').insert({ evento_id: ganas!.id, perfil_id: idDe(DOS) })).error).toBeNull();
    await sinCuenta.reload();
    await expect(sinCuenta.getByText(/^Llegó a las \d/)).toBeVisible();
    await capturar(sinCuenta, 'segui-mi-encuentro-2-llego');

    // En casa: ya no pide escribirle.
    expect((await base.from('todo_bien').insert({ evento_id: ganas!.id, perfil_id: idDe(DOS), bien: true })).error).toBeNull();
    await sinCuenta.reload();
    await expect(sinCuenta.getByText(/^Dijo que ya está en casa a las \d/)).toBeVisible();
    await expect(sinCuenta.getByText('Todavía no confirmó que llegó a casa. Escribile o llamale.')).toHaveCount(0);
    await capturar(sinCuenta, 'segui-mi-encuentro-3-en-casa');
    await sinDesborde(sinCuenta);

    // Dos deja de compartir: el mismo enlace ya no muestra nada.
    await dos.goto(`/eventos/${ganas!.id}`);
    await dos.getByRole('button', { name: 'Dejar de compartir', exact: true }).click();
    await expect(dos.getByText('Listo: el enlace que mandaste ya no muestra nada.')).toBeVisible();
    await sinCuenta.reload();
    await expect(sinCuenta.getByRole('heading', { name: 'Este enlace ya no está activo.' })).toBeVisible();
    await expect(sinCuenta.getByText('Caminata para seguir')).toHaveCount(0);
    await capturar(sinCuenta, 'segui-mi-encuentro-4-inactivo');

    // Un código inventado: lo mismo, sin pistas.
    await sinCuenta.goto(`/sigo/${'0'.repeat(64)}`);
    await expect(sinCuenta.getByRole('heading', { name: 'Este enlace ya no está activo.' })).toBeVisible();
  } finally {
    await Promise.all([dos, sinCuenta].map((p) => p.context().close()));
    await base.from('eventos').update({ cancelado: true }).eq('id', ganas!.id);
    if (apartados.length > 0) await base.from('eventos').update({ cancelado: false }).in('id', apartados);
  }
});
