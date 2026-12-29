/**
 * RECORRIDO "ENERO DE PUNTA A PUNTA" (s73-1): el ensayo general del primer taller con colegios (enero 2027), como fue el 37 para la beta.
 *   1) Una persona adulta sin cuenta abre /taller/CODIGO: ve las ganas sembradas antes de pedir cuenta y "Yo también" la manda a entrar.
 *   2) Otra llega por /recien-llegue: ve la bienvenida y pocas ganas, sin hora ni lugar exacto.
 *   3) Una tercera, con sesión, abre "Ideas para esta semana" y toca "Armarlas" en su propósito
 *      (del 26 dic al 20 ene; fuera de esas fechas, la primera idea que le salga, así el ensayo no se apaga en febrero).
 *   4) Entran 5 por el taller y se suman a las ganas: el enlace dice "¡Se armó!" y el proyector "Ya entraron 5".
 *   En todo el camino: ningún nombre de persona en las pantallas públicas, ningún lema y ningún botón verde ni turquesa.
 *   Corre después de "dora" (orden alfabético), así las 5 personas de prueba ya tienen perfil. Crea su taller y sus ganas y lo deja todo como estaba.
 */
import { expect, test, type Page } from '@playwright/test';
import { ideasDelMomento } from '../src/dominio/ideas';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const GANAS = 'Caminata de enero de prueba';
const NOMBRE = 'IA · Colegio de enero';
const CODIGO = 'ENERO27';
const REFRESCO_MS = 16_000;
const LEMA_PROHIBIDO = 'Libera tu potencial';

/** Pantalla pública: sin nombres de personas, sin lema y sin desbordes a 390 px. */
async function revisarPantallaPublica(pagina: Page) {
  const texto = await pagina.locator('body').innerText();
  for (const p of PERSONAS) expect(texto, 'una pantalla pública muestra a una persona').not.toContain(p.nombre);
  expect(texto).not.toContain(LEMA_PROHIBIDO);
  await sinDesborde(pagina);
}

/** Ningún botón con fondo verde o turquesa: el verde manda sobre el rojo y no es un gris. */
async function sinBotonesVerdes(pagina: Page) {
  const verdes = await pagina.locator('button, a[class*="boton"], a[role="button"]').evaluateAll((botones) => botones
    .map((b) => ({ texto: (b.textContent ?? '').trim(), fondo: getComputedStyle(b).backgroundColor }))
    .filter(({ fondo }) => {
      const [r, g, b, a = 1] = (fondo.match(/[\d.]+/g) ?? []).map(Number);
      return a > 0.3 && g - r > 40 && g - Math.min(r, b) > 40;
    }));
  expect(verdes, 'hay botones verdes o turquesa').toEqual([]);
}

/** El propósito de la temporada si está activo; si no, la primera idea de la lista. */
function nombreDeLaIdea(titulosEnPantalla: string[]): string {
  const propositos = ideasDelMomento(new Date(), true).filter((i) => i.id.startsWith('proposito-')).map((i) => i.titulo);
  return titulosEnPantalla.find((t) => propositos.includes(t)) ?? titulosEnPantalla[0];
}

test('Enero de punta a punta · del taller y el propósito a "¡Se armó!" y el proyector', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const ids = PERSONAS.map((p) => perfiles!.find((f) => f.nombre === p.nombre)!.id as string);
  const { data: lugar } = await base.from('lugares').select('id, zona').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: origenesDeAntes } = await base.from('origen_de_perfil').select('*').in('perfil_id', ids);

  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: GANAS, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(30), cierra_en: enHoras(2), minimo: 5, organizador_id: ids[0],
  }).select('id').single();
  expect(error).toBeNull();
  const visita = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const recienLlegada = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const conSesion = await browser.newContext({ storageState: sesionDe(PERSONAS[2]), viewport: { width: 390, height: 844 } });
  const proyector = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    expect((await base.from('inscripciones').insert({ evento_id: ganas!.id, perfil_id: ids[0] })).error).toBeNull();
    const { data: taller, error: errorTaller } = await base.from('talleres')
      .insert({ codigo: CODIGO, nombre: NOMBRE, evento_id: ganas!.id, creado_por: ids[0] }).select('id').single();
    expect(errorTaller).toBeNull();

    // 1) El enlace del taller, sin cuenta: las ganas sembradas antes de pedir nada.
    const salon = await proyector.newPage();
    await salon.goto(`/taller/${CODIGO}/pantalla`);
    await expect(salon.getByText('Escaneá el QR')).toBeVisible();
    const pagina = await visita.newPage();
    await pagina.goto(`/taller/${CODIGO.toLowerCase()}`);
    await expect(pagina.getByRole('heading', { name: `Te invitó el taller de ${NOMBRE}` })).toBeVisible();
    const tarjeta = pagina.getByRole('link', { name: new RegExp(GANAS) });
    await expect(tarjeta).toContainText('Yo también');
    await revisarPantallaPublica(pagina);
    await sinBotonesVerdes(pagina);
    await capturarPantalla(pagina, 'enero-taller');
    await tarjeta.click();
    await expect(pagina).toHaveURL(new RegExp(`/eventos/${ganas!.id}$`));
    await pagina.getByRole('button', { name: 'Yo también' }).click();
    await expect(pagina).toHaveURL(/\/entrar\?para=ganas$/);

    // 2) Recién llegué: bienvenida y pocas ganas, nunca la hora ni el lugar exacto.
    const llegada = await recienLlegada.newPage();
    await llegada.goto(`/recien-llegue?zona=${encodeURIComponent(lugar!.zona ?? '')}`);
    await expect(llegada.getByRole('heading', { name: 'Recién llegué. ¿Un café de una hora?' })).toBeVisible();
    expect(await llegada.getByRole('link', { name: /Yo también/ }).count()).toBeLessThanOrEqual(3);
    await expect(llegada.getByRole('link', { name: /Yo también|Armá la primera/ }).first()).toBeVisible();
    await revisarPantallaPublica(llegada);
    await sinBotonesVerdes(llegada);

    // 3) Su propósito desde "Ideas para esta semana": "Armarlas" abre "Tengo ganas de…" con la idea.
    const tres = await conSesion.newPage();
    await tres.goto('/inicio');
    const ideas = tres.getByRole('region', { name: 'Ideas para esta semana' });
    // La sección llega en streaming (Suspense): se espera su primer "Armarlas" antes de leerlas todas.
    await expect(ideas.getByRole('link', { name: /^Armarlas: / }).first()).toBeVisible();
    const etiquetas = await ideas.getByRole('link', { name: /^Armarlas: / }).evaluateAll((enlaces) => enlaces.map((e) => e.getAttribute('aria-label') ?? ''));
    expect(etiquetas.length, 'Tres no ve ninguna idea para armar').toBeGreaterThan(0);
    const idea = nombreDeLaIdea(etiquetas.map((e) => e.replace(/^Armarlas: /, '')));
    await sinBotonesVerdes(tres);
    await ideas.getByRole('link', { name: `Armarlas: ${idea}` }).click();
    await expect(tres).toHaveURL(/\/ganas\/nueva\?idea=/);
    await expect(tres.getByText(idea).first()).toBeVisible();
    await sinDesborde(tres);

    // 4) Entran 5 por el taller y se suman: se arma, y el proyector lo cuenta solo.
    await base.from('origen_de_perfil').delete().in('perfil_id', ids);
    expect((await base.from('origen_de_perfil').insert(ids.map((perfil_id) => ({ perfil_id, llego_de: 'taller', taller_id: taller!.id })))).error).toBeNull();
    for (const perfil_id of ids.slice(1)) {
      expect((await base.from('inscripciones').upsert({ evento_id: ganas!.id, perfil_id }, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    await pagina.goto(`/eventos/${ganas!.id}`);
    await expect(pagina.getByText('¡Se armó!')).toBeVisible();
    await revisarPantallaPublica(pagina);
    await sinBotonesVerdes(pagina);
    await capturarPantalla(pagina, 'enero-se-armo');

    await expect(salon.getByText('Ya entraron 5')).toBeVisible({ timeout: REFRESCO_MS });
    const textoDelSalon = await salon.locator('body').innerText();
    for (const p of PERSONAS) expect(textoDelSalon, 'el proyector muestra a una persona').not.toContain(p.nombre);
    expect(textoDelSalon).not.toContain(LEMA_PROHIBIDO);
    await capturarPantalla(salon, 'enero-proyector');
  } finally {
    for (const c of [visita, recienLlegada, conSesion, proyector]) await c.close();
    await base.from('origen_de_perfil').delete().in('perfil_id', ids);
    if (origenesDeAntes?.length) await base.from('origen_de_perfil').insert(origenesDeAntes);
    await base.from('talleres').delete().eq('codigo', CODIGO);
    expect((await base.from('eventos').delete().eq('id', ganas!.id)).error).toBeNull();
  }
});
