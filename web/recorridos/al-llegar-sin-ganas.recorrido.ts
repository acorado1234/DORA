/**
 * RECORRIDO "/SE-ARMA SIN GANAS": alguien llega del enlace de la bio y todavía no hay ninguna ganas abierta.
 *   Ve ideas de DORA (marcadas "Idea", nunca como ganas de alguien). Solo mirar no guarda adónde volver.
 *   Toca "Armarlas" → entra → su perfil → "Tengo ganas de…" recuerda la idea que eligió.
 *   1) Sin ninguna comunidad a la que entrar: los dos caminos para empezar.
 *   2) Idea con comunidad (s53-1): elige entre las que puede entrar ya, "Unirme y armarla" la une y abre el
 *      formulario lleno. Igual con una mesa (?hueco) y con ganas de otro lugar (?inspirada).
 *   Corre de los primeros (los archivos van por orden alfabético): después ya hay ganas de otros recorridos.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { NACE } from '../src/dominio/catalogos';
import { ideasParaPersona } from '../src/dominio/ideas';
import { baseLocal, CARPETA_CAPTURAS, entrarConCorreo, horasDesdeAhora, PERSONAS, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const VEINTIOCHO: Persona = { numero: 28, nombre: 'Prueba Veintiocho', correo: 'prueba28@dora.test' };
const VEINTINUEVE: Persona = { numero: 29, nombre: 'Prueba Veintinueve', correo: 'prueba29@dora.test' };
const CON_PERFIL = PERSONAS.slice(1);  // Uno arma su perfil después, en el recorrido dora
const [IDEA] = ideasParaPersona([]);

async function capturar(pagina: Page, nombre: string) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`) });
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

/** Desde /se-arma y sin cuenta: toca la idea, entra con su correo, arma su perfil y llega a "Tengo ganas de…". */
async function elegirIdeaYEntrar(visita: Page, persona: Persona) {
  await visita.getByRole('region', { name: 'Ideas para esta semana' }).getByRole('link', { name: `Armarlas: ${IDEA.titulo}` }).click();
  await expect(visita).toHaveURL(new RegExp(`/entrar\\?para=nuevas&idea=${IDEA.id}$`));
  await expect(visita.getByText('Al entrar, seguís directo a armar tus ganas.')).toBeVisible();
  await entrarConCorreo(visita, persona);
  await expect(visita).toHaveURL(/\/bienvenida$/);
  await visita.getByLabel('Tu nombre').fill(persona.nombre);
  await visita.getByLabel('Deporte').check();
  await visita.getByLabel(/Tengo 18 años o más/).check();
  await visita.getByRole('button', { name: 'Entrar a DORA' }).click();
  await expect(visita).toHaveURL(new RegExp(`/ganas/nueva\\?idea=${IDEA.id}$`));
}

async function borrarCuenta(persona: Persona) {
  const base = baseLocal();
  const { data: cuentas } = await base.auth.admin.listUsers({ perPage: 1000 });
  const cuenta = cuentas.users.find((u) => u.email === persona.correo);
  if (cuenta) expect((await base.auth.admin.deleteUser(cuenta.id)).error).toBeNull();
}

test('/se-arma sin ganas · elige una idea sin cuenta y la idea lo espera después de entrar', async ({ browser }) => {
  const base = baseLocal();
  const { data: abiertas, error } = await base.rpc('ganas_por_armarse');
  expect(error).toBeNull();
  expect(abiertas ?? [], 'este recorrido va antes de los que crean ganas: revisá que su nombre siga quedando de primero').toEqual([]);

  const contexto = await browser.newContext();
  try {
    const visita = await contexto.newPage();
    await visita.goto('/se-arma', { waitUntil: 'networkidle' });
    await expect(visita.getByRole('heading', { name: 'Todavía no hay ganas abiertas' })).toBeVisible();
    const ideas = visita.getByRole('region', { name: 'Ideas para esta semana' });
    await expect(ideas.getByText('Idea', { exact: true })).toHaveCount(5);
    await expect(ideas.getByText(/Faltan?|Yo también/)).toHaveCount(0);
    expect((await contexto.cookies()).some((c) => c.name === 'dora_volver'), 'mirar no guarda adónde volver').toBe(false);
    await capturar(visita, 'se-arma-sin-ganas');

    await elegirIdeaYEntrar(visita, VEINTIOCHO);
    await expect(visita.getByText(`“${IDEA.titulo}” se arma dentro de una comunidad`)).toBeVisible();
    await expect(visita.getByRole('link', { name: 'Crear una comunidad' })).toBeVisible();
    await expect(visita.getByRole('link', { name: 'Ver las que están por nacer' })).toBeVisible();
    await capturar(visita, 'se-arma-idea-sin-comunidad');
  } finally {
    await contexto.close();
    await borrarCuenta(VEINTIOCHO);
  }
});

test('idea-con-comunidad · quien llega nuevo elige comunidad, se une y la arma en un toque', async ({ browser }) => {
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', CON_PERFIL.map((p) => p.nombre));
  const ids = CON_PERFIL.map((p) => perfiles!.find((x) => x.nombre === p.nombre)!.id as string);
  const cola = Date.now().toString(36);
  const crearComunidad = async (nombre: string, miembros: number, forma_de_entrar = 'abierta') => {
    const { data, error } = await base.from('comunidades')
      .insert({ slug: `${nombre.toLowerCase().replaceAll(' ', '-')}-${cola}`, nombre, tipo: 'abierta', area: 'deporte', forma_de_entrar, creada_por: ids[0] })
      .select('id, slug').single();
    expect(error).toBeNull();
    for (const perfil_id of ids.slice(0, miembros)) {
      await base.from('miembros').upsert({ comunidad_id: data!.id, perfil_id }, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true });
    }
    return data as { id: string; slug: string };
  };
  const libre = await crearComunidad('Corredores de prueba', NACE);
  const otras = [await crearComunidad('Por nacer de prueba', NACE - 1), await crearComunidad('Con enlace de prueba', NACE, 'invitacion')];
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const horas = horasDesdeAhora();
  let mesa = '';
  let ganas = '';

  const contexto = await browser.newContext();
  try {
    const visita = await contexto.newPage();
    await visita.goto('/se-arma', { waitUntil: 'networkidle' });
    await elegirIdeaYEntrar(visita, VEINTINUEVE);

    // Solo salen las que sirven ya: ni las que no nacieron ni las que piden invitación.
    await expect(visita.getByRole('heading', { name: '¿Con qué comunidad la armás?' })).toBeVisible();
    const lista = visita.getByRole('list', { name: 'Comunidades para empezar' });
    const unirme = lista.getByRole('listitem').filter({ hasText: 'Corredores de prueba' }).getByRole('button', { name: 'Unirme y armarla' });
    await expect(unirme).toBeVisible();
    await expect(lista).not.toContainText('Por nacer de prueba');
    await expect(lista).not.toContainText('Con enlace de prueba');
    expect((await unirme.boundingBox())!.height, 'el botón mide 44 px o más').toBeGreaterThanOrEqual(44);
    await capturar(visita, 'idea-con-comunidad-elegir');

    // Un toque: es miembro y el formulario trae título, día y hora de la idea.
    await unirme.click();
    await expect(visita).toHaveURL(new RegExp(`/comunidades/${libre.slug}/eventos/nuevo\\?idea=${IDEA.id}$`));
    await expect(visita.getByLabel('Nombre', { exact: true })).toHaveValue(IDEA.titulo);
    await expect(visita.locator('#fecha')).toHaveValue(IDEA.fecha);
    await expect(visita.locator('#hora')).toHaveValue(IDEA.hora);
    await capturar(visita, 'idea-con-comunidad-formulario');
    const { data: nueva } = await base.from('perfiles').select('id').eq('nombre', VEINTINUEVE.nombre).single();
    const misMembresias = () => base.from('miembros').select('comunidad_id').eq('perfil_id', nueva!.id);
    expect((await misMembresias()).data).toEqual([{ comunidad_id: libre.id }]);

    // Con una comunidad, "+" es la de siempre.
    await visita.goto(`/ganas/nueva?idea=${IDEA.id}`);
    await expect(visita.getByRole('list', { name: 'Tus comunidades' })).toContainText('Corredores de prueba');

    // Lo mismo con una mesa guardada y con ganas de otro lugar, cada vez sin comunidades.
    const { data: hueco, error: e1 } = await base.from('huecos_lugar')
      .insert({ lugar_id: lugar!.id, inicia_en: horas(50), cupo: 8, creado_por: ids[0] }).select('id').single();
    expect(e1).toBeNull();
    mesa = hueco!.id;
    const { data: evento, error: e2 } = await base.from('eventos').insert({
      titulo: 'Yoga de otro lugar de prueba', modalidad: 'virtual', inicia_en: horas(50), cierra_en: horas(25), minimo: 5,
      organizador_id: ids[0], comunidad_id: libre.id,
    }).select('id').single();
    expect(e2).toBeNull();
    ganas = evento!.id;
    for (const [busqueda, revisar] of [
      [`hueco=${mesa}`, () => expect(visita.locator('form:has(#fecha) input[name="hueco"]')).toHaveValue(mesa)],
      [`inspirada=${ganas}`, () => expect(visita.getByLabel('Nombre', { exact: true })).toHaveValue('Yoga de otro lugar de prueba')],
    ] as const) {
      expect((await base.from('miembros').delete().eq('perfil_id', nueva!.id)).error).toBeNull();
      await visita.goto(`/ganas/nueva?${busqueda}`);
      await unirme.click();
      await expect(visita).toHaveURL(new RegExp(`/comunidades/${libre.slug}/eventos/nuevo\\?${busqueda}$`));
      await revisar();
      expect((await misMembresias()).data).toHaveLength(1);
    }

    // Si la comunidad cambia mientras la mira, no la une: vuelve a elegir, sin perder la idea.
    expect((await base.from('miembros').delete().eq('perfil_id', nueva!.id)).error).toBeNull();
    await visita.goto(`/ganas/nueva?idea=${IDEA.id}`);
    await expect(unirme).toBeVisible();
    expect((await base.from('comunidades').update({ forma_de_entrar: 'invitacion' }).eq('id', libre.id)).error).toBeNull();
    await unirme.click();
    await expect(visita.getByText(`“${IDEA.titulo}” se arma dentro de una comunidad`)).toBeVisible();
    expect((await misMembresias()).data).toHaveLength(0);
  } finally {
    await contexto.close();
    if (mesa) await base.from('huecos_lugar').delete().eq('id', mesa);
    if (ganas) await base.from('eventos').delete().eq('id', ganas);
    await base.from('comunidades').delete().in('id', [libre.id, ...otras.map((c) => c.id)]);
    await borrarCuenta(VEINTINUEVE);
  }
});
