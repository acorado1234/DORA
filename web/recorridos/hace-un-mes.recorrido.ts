/**
 * RECORRIDO "HACE UN MES" (s77-2): una comunidad de prueba con unas ganas de Uno de hace 30 días, con 3 llegadas
 *   verificadas (Uno, Tres y Treinta y ocho, una cuenta nueva que nace aquí para que ese sea su último encuentro)
 *   y una foto visible (y otra oculta, que nunca sale). Treinta y ocho abre Inicio y ve la
 *   tarjeta con la foto, "Hace un mes: … (fueron 3)", "Repetirlo" y la X; ningún nombre de persona. "Repetirlo"
 *   abre "Tengo ganas de…" ya llenado y no publica nada. La X la quita y al recargar no vuelve. Cuatro, que su
 *   última llegada es de hace 10 días, no la ve. Captura hace-un-mes.png a 390 px sin desbordes.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Browser } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, horasDesdeAhora, iniciarSesion, PERSONAS, sesionDe, type Persona } from './personas';

const [UNO, , TRES, CUATRO] = PERSONAS;
const NUEVA: Persona = { numero: 38, nombre: 'Prueba Treinta y ocho', correo: 'prueba38@dora.test' };
const NOMBRE = 'Ajedrez de prueba de hace un mes';
const TITULO = 'Ajedrez de prueba en el parque';
const FOTO = path.join(__dirname, 'foto-de-prueba.jpg');
const DIA_MS = 24 * 3_600_000;

async function abrirInicio(browser: Browser, sesion: string | Awaited<ReturnType<typeof iniciarSesion>>) {
  const pagina = await (await browser.newContext({ storageState: sesion })).newPage();
  await pagina.goto('/inicio');
  return pagina;
}

test('Hace un mes: la foto vuelve al Inicio con "Repetirlo" y la X; quien llegó a otra cosa hace 10 días no la ve', async ({ browser }) => {
  test.setTimeout(120_000);
  const base = baseLocal();
  const { data: cuenta, error: alCrear } = await base.auth.admin.createUser({ email: NUEVA.correo, password: CONTRASENA, email_confirm: true });
  expect(alCrear).toBeNull();
  const perfilNuevo = { id: cuenta.user!.id, nombre: NUEVA.nombre, rol: 'Profesional', intereses: ['arte'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfilNuevo)).error).toBeNull();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [...PERSONAS, NUEVA].map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const TODAS = [...PERSONAS, NUEVA];
  const horas = horasDesdeAhora();

  const { data: comunidad, error } = await base.from('comunidades').insert({
    slug: `hace-un-mes-prueba-${Date.now()}`, nombre: NOMBRE, tipo: 'abierta', area: 'arte', creada_por: idDe(UNO),
  }).select('id, slug').single();
  expect(error).toBeNull();
  const eventos: string[] = [];
  const rutas: string[] = [];
  try {
    for (const p of TODAS) {
      const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
      expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }

    // Dos encuentros virtuales de Uno, armados a futuro con los 5 y corridos al pasado: hace 30 y 10 días.
    for (const dias of [30, 10]) {
      const { data: ganas, error: errorGanas } = await base.from('eventos').insert({
        titulo: TITULO, modalidad: 'virtual', inicia_en: horas(96), cierra_en: horas(72), minimo: 5, duracion_min: 60,
        organizador_id: idDe(UNO), comunidad_id: comunidad!.id,
      }).select('id').single();
      expect(errorGanas).toBeNull();
      eventos.push(ganas!.id);
      for (const p of TODAS) {
        const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
        expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
      }
      const iniciaEn = new Date(Date.now() - dias * DIA_MS).toISOString();
      expect((await base.from('eventos').update({ inicia_en: iniciaEn, cierra_en: iniciaEn }).eq('id', ganas!.id)).error).toBeNull();
    }
    const [haceUnMes, haceDiez] = eventos;
    for (const p of [UNO, TRES, NUEVA]) {
      expect((await base.from('llegadas').insert({ evento_id: haceUnMes, perfil_id: idDe(p), verificada: true })).error).toBeNull();
    }
    expect((await base.from('llegadas').insert({ evento_id: haceDiez, perfil_id: idDe(CUATRO), verificada: true })).error).toBeNull();

    // Una foto visible de Tres y una oculta de Uno.
    for (const [p, oculta] of [[TRES, false], [UNO, true]] as const) {
      const ruta = `${haceUnMes}/${idDe(p)}/hace-un-mes-${oculta ? 'oculta' : 'visible'}.jpg`;
      expect((await base.storage.from('recuerdos').upload(ruta, readFileSync(FOTO), { contentType: 'image/jpeg' })).error).toBeNull();
      rutas.push(ruta);
      expect((await base.from('recuerdos').insert({ evento_id: haceUnMes, perfil_id: idDe(p), ruta, oculta })).error).toBeNull();
    }

    const nueva = await abrirInicio(browser, await iniciarSesion(NUEVA));
    const tarjeta = nueva.locator('[data-prueba="hace-un-mes"]');
    await expect(tarjeta).toContainText(`Hace un mes: ${TITULO} (fueron 3)`);
    await expect(tarjeta.locator('img')).toHaveCount(1);
    await expect(tarjeta.locator('img')).toHaveAttribute('src', /hace-un-mes-visible/);
    for (const p of TODAS) await expect(tarjeta).not.toContainText(p.nombre);
    await expect(tarjeta.getByRole('link', { name: 'Repetirlo' })).toHaveAttribute('href', `/comunidades/${comunidad!.slug}/eventos/nuevo?repetir=${haceUnMes}`);
    await tarjeta.scrollIntoViewIfNeeded();
    await capturar(nueva, 'hace-un-mes');
    await sinDesborde(nueva);

    // "Repetirlo": el formulario llega lleno y no se publicó nada.
    await tarjeta.getByRole('link', { name: 'Repetirlo' }).click();
    await expect(nueva.locator('input[name="titulo"]')).toHaveValue(TITULO);
    const { count } = await base.from('eventos').select('id', { count: 'exact', head: true }).eq('comunidad_id', comunidad!.id);
    expect(count).toBe(2);

    // La X la quita y al recargar no vuelve.
    await nueva.goto('/inicio');
    await tarjeta.getByRole('button', { name: 'No volver a mostrar' }).click();
    await expect(tarjeta).toHaveCount(0);
    await nueva.reload();
    await expect(nueva.getByRole('heading', { name: 'Cerca' })).toBeVisible();
    await expect(tarjeta).toHaveCount(0);

    // Cuatro: su última llegada es de hace 10 días, así que no hay recuerdo de hace un mes.
    const cuatro = await abrirInicio(browser, sesionDe(CUATRO));
    await expect(cuatro.getByRole('heading', { name: 'Cerca' })).toBeVisible();
    await expect(cuatro.locator('[data-prueba="hace-un-mes"]')).toHaveCount(0);

    for (const pagina of [nueva, cuatro]) await pagina.context().close();
  } finally {
    await base.from('tarjetas_cerradas').delete().eq('tipo', 'hace_un_mes').in('clave', eventos);
    if (rutas.length) await base.storage.from('recuerdos').remove(rutas);
    if (eventos.length) await base.from('eventos').delete().in('id', eventos);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    await base.auth.admin.deleteUser(cuenta.user!.id).catch(() => undefined);
  }
});
