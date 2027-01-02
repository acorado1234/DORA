/**
 * RECORRIDO "AHORA" (s29-1): arriba de Mi semana, el encuentro que está por pasar con UNA acción según la hora.
 *   1 h 30 min antes → "Ahora" con Cómo llegar. 10 min antes (ventana de "Ya llegué") → "Ahora" con "Ya llegué".
 *   Ya marcó "Ya llegué" → "Para empezar" con una frase y "Otra" (s33-1). A los 20 min de 1 h, sin "¿Se quedan más?";
 *   a los 55 min, "¿Se quedan más?" con "Me quiero ir" al lado (s35-2). 5 h antes → no hay "Ahora".
 *   A los 20 min de 1 h, sin "Cómo volvés"; a los 55 min, Dos (que llegó) lo ve, toca "Uber o taxi" y ve su consejo
 *   con "Avisar a alguien de confianza" (s80-1).
 *   45 min antes, Dos (que confirmó) ve "Voy en camino" y lo toca desde Inicio (s29-1, parte 3).
 *   45 min después del fin, Dos (que llegó) ve "¿Ya estás en casa?" una sola vez en Mi semana, y también en Inicio.
 *   La misma tarjeta sale arriba de Inicio (1 h 30 antes sí; 5 h antes no).
 *   La hora se simula moviendo inicia_en del encuentro de prueba.
 * Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas. Mientras corre, aparta (cancela) los
 * encuentros de las 3 h alrededor que dejaron otros recorridos y al final los devuelve como estaban.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe, type Persona } from './personas';

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona) });
  return contexto.newPage();
}

const enMinutos = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

test('Ahora · Dos ve Cómo llegar 1 h 30 antes (en Mi semana y en Inicio), "Ya llegué" en la ventana, "Para empezar" al llegar y nada 5 h antes', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const base = baseLocal();
  const { data: lugar, error: errorLugar } = await base.from('lugares').insert({
    nombre: 'Café de ahora de prueba', tipo: 'biblioteca', direccion: 'Avenida de prueba 3-21, Zona 1', zona: 'Zona 1',
    latitud: 14.6349, longitud: -90.5069,
  }).select('id').single();
  expect(errorLugar).toBeNull();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Café de ahora', modalidad: 'presencial', inicia_en: enMinutos(48 * 60), cierra_en: enMinutos(23 * 60), minimo: 5,
    lugar_id: lugar!.id, organizador_id: idDe(UNO),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of PERSONAS) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const moverA = async (minutos: number) => {
    // En persona se decide 24 h antes (eventos_presencial_decide_24h): cierra 24 h antes de empezar.
    // Una sola hora de base para las dos: si no, el cierre puede quedar 1 ms tarde y la base lo rechaza.
    const inicia = Date.now() + minutos * 60_000;
    const cambio = { inicia_en: new Date(inicia).toISOString(), cierra_en: new Date(inicia - 24 * 3_600_000).toISOString() };
    expect((await base.from('eventos').update(cambio).eq('id', ganas!.id)).error).toBeNull();
  };
  const ahora = (pagina: Page) => pagina.getByRole('region', { name: 'Ahora' });
  // Las cinco se suman mientras se puede; después las ganas "empiezan" en 1 h 30.
  await moverA(90);
  const { data: cercanos } = await base.from('eventos').select('id').eq('cancelado', false).neq('id', ganas!.id)
    .gte('inicia_en', enMinutos(-180)).lte('inicia_en', enMinutos(180));
  const apartados = (cercanos ?? []).map((e) => e.id);
  if (apartados.length > 0) expect((await base.from('eventos').update({ cancelado: true }).in('id', apartados)).error).toBeNull();

  const dos = await abrirComo(browser, DOS);
  try {
    // 1 h 30 antes: "Ahora" con el encuentro, cuántos van y Cómo llegar.
    await dos.goto('/semana');
    await expect(ahora(dos).getByText('Café de ahora', { exact: true })).toBeVisible();
    await expect(ahora(dos).getByText('Ya van 5')).toBeVisible();
    await expect(ahora(dos).getByRole('link', { name: 'Abrir en Maps' })).toHaveAttribute('href', /14\.6349/);
    await capturar(dos, 'ahora-1-como-llegar');
    await sinDesborde(dos);

    // La misma tarjeta, arriba de Inicio, antes de "Cerca".
    await dos.goto('/inicio');
    await expect(ahora(dos).getByText('Café de ahora', { exact: true })).toBeVisible();
    await expect(ahora(dos).getByRole('link', { name: 'Abrir en Maps' })).toHaveAttribute('href', /14\.6349/);
    await capturar(dos, 'ahora-1b-inicio');
    await sinDesborde(dos);

    // 45 min antes: Dos confirmó, así que la acción es "Voy en camino" (el mismo aviso del encuentro).
    expect((await base.from('inscripciones').update({ confirmado_en: new Date().toISOString() })
      .eq('evento_id', ganas!.id).eq('perfil_id', idDe(DOS))).error).toBeNull();
    await moverA(45);
    await dos.reload();
    await ahora(dos).getByRole('button', { name: 'Voy en camino' }).click();
    await expect(ahora(dos).getByRole('button', { name: 'Voy en camino' })).toHaveAttribute('aria-pressed', 'true');
    const { data: aviso } = await base.from('en_camino').select('estado').eq('evento_id', ganas!.id).eq('perfil_id', idDe(DOS)).single();
    expect(aviso?.estado).toBe('voy');
    await capturar(dos, 'ahora-1c-en-camino');
    await sinDesborde(dos);
    await dos.goto('/semana'); // lo que sigue se revisa en Mi semana

    // 10 min antes: la ventana de "Ya llegué" (el mismo botón del encuentro).
    await moverA(10);
    await dos.reload();
    await expect(ahora(dos).getByRole('button', { name: /Ya llegué/ })).toBeVisible();
    await expect(ahora(dos).getByRole('link', { name: 'Abrir en Maps' })).toHaveCount(0);
    await capturar(dos, 'ahora-2-ya-llegue');
    await sinDesborde(dos);

    // Ya llegó: en vez del botón, "Para empezar" con una frase; "Otra" la cambia solo para Dos.
    await expect(ahora(dos).getByRole('group', { name: 'Para empezar' })).toHaveCount(0);
    expect((await base.from('llegadas').insert({ evento_id: ganas!.id, perfil_id: idDe(DOS) })).error).toBeNull();
    await dos.reload();
    const paraEmpezar = ahora(dos).getByRole('group', { name: 'Para empezar' });
    await expect(ahora(dos).getByRole('button', { name: /Ya llegué/ })).toHaveCount(0);
    const frase = paraEmpezar.locator('p');
    const primera = (await frase.textContent())?.trim();
    expect(primera, 'la frase de arranque').toMatch(/^Cada quien/);
    await paraEmpezar.getByRole('button', { name: 'Otra' }).click();
    await expect(frase).not.toHaveText(primera!);
    await capturar(dos, 'ahora-3-para-empezar');
    await sinDesborde(dos);

    // A los 20 min de un encuentro de 1 h todavía no toca cerrar: nada de "¿Se quedan más?".
    const seQuedanMas = (pagina: Page) => ahora(pagina).getByText(/^¿Se quedan más\?/);
    await moverA(-20);
    await dos.reload();
    await expect(ahora(dos).getByRole('group', { name: 'Para empezar' })).toBeVisible();
    await expect(seQuedanMas(dos)).toHaveCount(0);
    const comoVolves = (pagina: Page) => ahora(pagina).getByRole('group', { name: 'Cómo volvés' });
    await expect(comoVolves(dos)).toHaveCount(0);

    // A los 55 min: "¿Se quedan más?" con "Me quiero ir" al lado. Nada que contar ni "Me quedo".
    await moverA(-55);
    await dos.reload();
    await expect(seQuedanMas(dos)).toBeVisible();
    await expect(ahora(dos).getByRole('button', { name: /Me quedo/ })).toHaveCount(0);

    // A los 55 min (5 antes del fin), Dos ya llegó: "Cómo volvés" con 3 toques; "Uber o taxi" da su consejo y el aviso.
    await expect(comoVolves(dos).getByRole('button')).toHaveCount(3);
    await expect(comoVolves(dos).getByRole('button', { name: 'Avisar a alguien de confianza' })).toHaveCount(0);
    await comoVolves(dos).getByRole('button', { name: 'Uber o taxi' }).click();
    await expect(comoVolves(dos).getByRole('button', { name: 'Uber o taxi' })).toHaveAttribute('aria-pressed', 'true');
    await expect(comoVolves(dos).getByText(/mandá la placa a tu contacto de confianza/)).toBeVisible();
    await expect(comoVolves(dos).getByRole('button', { name: 'Avisar a alguien de confianza' })).toBeVisible();
    await capturar(dos, 'como-volves');
    await sinDesborde(dos);
    await ahora(dos).getByRole('button', { name: 'Me quiero ir' }).click();
    await expect(ahora(dos).getByRole('button', { name: 'Me voy, todo bien' })).toBeVisible();
    await expect(ahora(dos).getByRole('button', { name: 'Avisar a mi contacto de confianza' })).toBeVisible();
    await capturar(dos, 'ahora-4-se-quedan-mas');
    await sinDesborde(dos);

    // 45 min después del fin (1 h de encuentro): Dos llegó, así que toca "¿Ya estás en casa?", una sola vez por este encuentro
    // (otros recorridos pueden dejarle a Dos su propio "¿Ya estás en casa?" abajo).
    const yaEnCasa = (pagina: Page) => pagina.getByRole('form', { name: '¿Ya estás en casa?' }).filter({ hasText: 'Después de Café de ahora' });
    await moverA(-105);
    await dos.reload();
    await expect(yaEnCasa(dos)).toHaveCount(1);
    await expect(ahora(dos).getByRole('form', { name: '¿Ya estás en casa?' })).toBeVisible();
    await capturar(dos, 'ahora-5-ya-en-casa');
    await sinDesborde(dos);
    await dos.goto('/inicio');
    await expect(ahora(dos).getByRole('form', { name: '¿Ya estás en casa?' })).toBeVisible();
    await dos.goto('/semana');

    // 5 h antes: todavía no hay "Ahora".
    await moverA(300);
    await dos.reload();
    await expect(dos.getByRole('heading', { name: 'Se armó' })).toBeVisible();
    await expect(ahora(dos)).toHaveCount(0);
    await dos.goto('/inicio');
    await expect(dos.getByRole('heading', { name: 'Cerca' })).toBeVisible();
    await expect(ahora(dos)).toHaveCount(0);
  } finally {
    await dos.context().close();
    await base.from('llegadas').delete().eq('evento_id', ganas!.id);
    await base.from('en_camino').delete().eq('evento_id', ganas!.id);
    await base.from('eventos').update({ cancelado: true }).eq('id', ganas!.id);
    if (apartados.length > 0) await base.from('eventos').update({ cancelado: false }).in('id', apartados);
  }
});
