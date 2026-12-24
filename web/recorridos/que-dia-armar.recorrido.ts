/**
 * RECORRIDO "¿QUÉ DÍA LES QUEDA?" (3/3 y 4/3, s63-3 y s63-4): ganó el sábado, se arma y les avisa.
 *   Una votación ya cerrada (cierra_en movido en la base local) donde el primer horario ganó con 3. Quien la propuso ve
 *   "Ganó el … les queda a 3 personas" y "Armarlas", que abre "Tengo ganas de…" con el título y el día ganador llenos
 *   y la votación escondida (solo falta el lugar). Quien votó no ve "Armarlas"… hasta 48 h después del cierre: ahí
 *   ve "Nadie la armó todavía. ¿La armás vos?" y "Armarlas" con el mismo formulario. Con unas ganas ya atadas, quien votó
 *   ve el aviso "Ya hay día para …: ¿vas?", que lleva a las ganas con "Yo también".
 *   Atar las ganas y a quién le sale el aviso (una vez, sin bloqueos, al aprobarse) lo prueba
 *   supabase/pruebas/que-dia-armar.test.ts. Las cuentas y la comunidad nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, crearCuenta, iniciarSesion, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const persona = (numero: number, apodo: string): Persona => ({ numero, nombre: `Prueba ${apodo}`, correo: `prueba${numero}@dora.test` });
const PROPUSO = persona(54, 'Cincuenta y Cuatro');
const VOTO = persona(55, 'Cincuenta y Cinco');
const TAMBIEN_VOTO = persona(56, 'Cincuenta y Seis');

const TITULO = 'Ajedrez para armar';
const PREGUNTA = `¿Qué día les queda para ${TITULO}?`;
const HORA = 3_600_000;
const FECHA_GT = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Guatemala' });

const tarjeta = (pagina: Page) => pagina.getByRole('article', { name: PREGUNTA });
async function abrirComunidad(pagina: Page, enlace: string) {
  await pagina.goto(enlace);
  await pagina.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
}

test('¿Qué día les queda? · ganó un día: quien propuso lo arma y a quien votó le avisan', async ({ browser }) => {
  const base = baseLocal();
  const ids: string[] = [];
  for (const p of [PROPUSO, VOTO, TAMBIEN_VOTO]) ids.push(await crearCuenta(p));
  const [propuso, voto, tambien] = ids;
  const slug = `que-dia-armar-${Date.now()}`;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug, nombre: 'Ajedrez para armar', tipo: 'abierta', area: 'juegos', departamento: 'Guatemala' }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('miembros').insert(ids.map((perfil_id) => ({ comunidad_id: comunidad!.id, perfil_id })))).error).toBeNull();

  // La votación, ya cerrada: el sábado (en 4 días) lo marcaron las 3 personas; el domingo, solo quien propuso.
  const sabado = new Date(Date.now() + 4 * 24 * HORA);
  sabado.setUTCMinutes(0, 0, 0);
  const domingo = new Date(sabado.getTime() + 24 * HORA);
  const { data: votacion } = await base.from('votaciones_dia')
    .insert({ comunidad_id: comunidad!.id, propuso_id: propuso, titulo: TITULO, cierra_en: new Date(Date.now() - 60_000).toISOString() })
    .select('id').single();
  const { data: opciones } = await base.from('votaciones_opciones')
    .insert([sabado, domingo].map((d) => ({ votacion_id: votacion!.id, inicia_en: d.toISOString() }))).select('id, inicia_en').order('inicia_en');
  const [delSabado, delDomingo] = opciones!.map((o) => o.id);
  expect((await base.from('votaciones_votos').insert([
    ...ids.map((perfil_id) => ({ opcion_id: delSabado, perfil_id })), { opcion_id: delDomingo, perfil_id: propuso },
  ])).error).toBeNull();

  const contextos = await Promise.all([PROPUSO, VOTO].map(async (p) => browser.newContext({ storageState: await iniciarSesion(p) })));
  try {
    const [dePropuso, deVoto] = await Promise.all(contextos.map((c) => c.newPage()));
    const enLaComunidad = `/comunidades/${slug}`;

    // Quien propuso: qué día ganó, a cuántas personas les queda, y "Armarlas".
    await abrirComunidad(dePropuso, enLaComunidad);
    await expect(tarjeta(dePropuso)).toContainText('les queda a 3 personas');
    await expect(tarjeta(dePropuso).getByRole('button', { pressed: true }).first()).toBeDisabled();
    await sinDesborde(dePropuso);
    await capturar(dePropuso, 'que-dia-armarlas');
    await tarjeta(dePropuso).getByRole('link', { name: 'Armarlas' }).click();

    // "Tengo ganas de…" con el título y el día ganador; la votación viaja escondida. Solo falta el lugar.
    await expect(dePropuso).toHaveURL(new RegExp(`${enLaComunidad}/eventos/nuevo\\?votacion=${votacion!.id}$`));
    await expect(dePropuso.getByLabel('Nombre')).toHaveValue(TITULO);
    await expect(dePropuso.getByLabel('Día', { exact: true })).toHaveValue(FECHA_GT.format(sabado));
    await expect(dePropuso.locator('input[name="votacion"]')).toHaveValue(votacion!.id);
    await sinDesborde(dePropuso);
    await capturar(dePropuso, 'que-dia-armar-formulario');

    // Quien votó ve qué día ganó, pero no "Armarlas".
    await abrirComunidad(deVoto, enLaComunidad);
    await expect(tarjeta(deVoto)).toContainText('les queda a 3 personas');
    await expect(tarjeta(deVoto).getByRole('link', { name: 'Armarlas' })).toHaveCount(0);

    // A las 48 h del cierre sin armarse (s63-4): quien votó el día ganador ve "Nadie la armó todavía" y la puede tomar.
    expect((await base.from('votaciones_dia').update({ cierra_en: new Date(Date.now() - 49 * HORA).toISOString() }).eq('id', votacion!.id)).error).toBeNull();
    await abrirComunidad(deVoto, enLaComunidad);
    await expect(tarjeta(deVoto)).toContainText('Nadie la armó todavía. ¿La armás vos?');
    await sinDesborde(deVoto);
    await capturar(deVoto, 'que-dia-tomarla');
    await tarjeta(deVoto).getByRole('link', { name: 'Armarlas' }).click();
    await expect(deVoto).toHaveURL(new RegExp(`${enLaComunidad}/eventos/nuevo\\?votacion=${votacion!.id}$`));
    await expect(deVoto.getByLabel('Día', { exact: true })).toHaveValue(FECHA_GT.format(sabado));

    // Ya armadas (atadas a la votación): a quien votó le llega "Ya hay día" y lo lleva a las ganas con "Yo también".
    const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
    const { data: ganas } = await base.from('eventos').insert({
      comunidad_id: comunidad!.id, organizador_id: propuso, titulo: TITULO, modalidad: 'presencial', lugar_id: lugar!.id,
      inicia_en: sabado.toISOString(), cierra_en: new Date(sabado.getTime() - 24 * HORA).toISOString(), minimo: 5,
      proposito: 'Ganas de prueba armadas con el día que ganó.',
    }).select('id').single();
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    expect((await base.from('votaciones_dia').update({ evento_id: ganas!.id }).eq('id', votacion!.id)).error).toBeNull();
    expect((await base.from('avisos').insert([voto, tambien].map((perfil_id) => ({ perfil_id, tipo: 'hay_dia', evento_id: ganas!.id })))).error).toBeNull();

    await deVoto.goto('/avisos');
    const aviso = deVoto.getByRole('link', { name: new RegExp(`Ya hay día para ${TITULO}: ¿vas\\?`) });
    await expect(aviso).toBeVisible();
    await sinDesborde(deVoto);
    await capturar(deVoto, 'que-dia-hay-dia');
    await aviso.click();
    await expect(deVoto).toHaveURL(new RegExp(`/eventos/${ganas!.id}$`));
    await expect(deVoto.getByRole('button', { name: 'Yo también' })).toBeVisible();

    // Armada, la tarjeta ya no ofrece armarla otra vez.
    await abrirComunidad(dePropuso, enLaComunidad);
    await expect(tarjeta(dePropuso)).toContainText('Ya hay día');
    await expect(tarjeta(dePropuso).getByRole('link', { name: 'Armarlas' })).toHaveCount(0);
  } finally {
    await Promise.all(contextos.map((c) => c.close()));
    await base.from('votaciones_dia').delete().eq('comunidad_id', comunidad!.id);
    await base.from('eventos').delete().eq('comunidad_id', comunidad!.id);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    for (const cuenta of ids) await base.auth.admin.deleteUser(cuenta).catch(() => undefined);
  }
});
