/**
 * RECORRIDO "LO QUE MOVIÓ TU COLEGIO" (s74-2): una comunidad oficial verificada recién hecha, con Uno como su gestor
 * y Dos como miembro común. Uno ve "Lo que movió tu colegio" en la comunidad y entra a /comunidades/SLUG/mes:
 * con este mes vacío la base esconde todo (menos de 5), así que ve el texto de "todavía pocos" y no la tarjeta
 * para compartir. Dos no ve el enlace y, si escribe la ruta, solo lee que es para quien administra.
 * Ningún nombre de persona en la pantalla. Foto a 390 px: colegio-mes. Lo deja todo como estaba.
 * Va después de dora.recorrido.ts (orden alfabético), que es quien les pone nombre a las personas de prueba.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe, type Persona } from './personas';

const [UNO, DOS] = PERSONAS;
const NOMBRE = 'IA · Colegio del mes';

async function abrirComo(browser: Browser, persona: Persona): Promise<Page> {
  const contexto = await browser.newContext({ storageState: sesionDe(persona), viewport: { width: 390, height: 844 } });
  return contexto.newPage();
}

async function sinNombresDePersonas(pagina: Page) {
  const texto = await pagina.locator('main').innerText();
  for (const p of PERSONAS) expect(texto, 'la pantalla muestra a una persona').not.toContain(p.nombre);
}

test('/comunidades/SLUG/mes · el gestor ve el mes (todavía pocos) y un miembro común no', async ({ browser }) => {
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre]);
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const { data: comunidad, error } = await base.from('comunidades').insert({
    slug: `colegio-mes-${Date.now()}`, nombre: NOMBRE, tipo: 'institucion', area: 'arte', verificada: true, creada_por: idDe(UNO),
  }).select('id, slug').single();
  expect(error).toBeNull();
  try {
    expect((await base.from('gestores').upsert({ comunidad_id: comunidad!.id, perfil_id: idDe(UNO) }, { ignoreDuplicates: true })).error).toBeNull();
    for (const p of [UNO, DOS]) {
      const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
      expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    const ruta = `/comunidades/${comunidad!.slug}`;

    const uno = await abrirComo(browser, UNO);
    await uno.goto(ruta);
    await uno.getByRole('link', { name: 'Lo que movió tu colegio' }).click();
    await expect(uno).toHaveURL(new RegExp(`${ruta}/mes$`));
    await expect(uno.getByRole('heading', { name: /^Lo que movió tu colegio en / })).toBeVisible();
    await expect(uno.getByText('Todavía pocos para mostrar: aquí va lo que se arme')).toBeVisible();
    await expect(uno.getByRole('link', { name: 'Compartir el mes por WhatsApp' })).toHaveCount(0);
    await expect(uno.getByLabel('Cifras del mes')).toHaveCount(0);
    await expect(uno.getByLabel('Lo que viene')).toBeVisible();
    await sinNombresDePersonas(uno);
    await capturarPantalla(uno, 'colegio-mes');
    await sinDesborde(uno);

    const dos = await abrirComo(browser, DOS);
    await dos.goto(ruta);
    await expect(dos.getByText(NOMBRE).first()).toBeVisible();
    await expect(dos.getByRole('link', { name: 'Lo que movió tu colegio' })).toHaveCount(0);
    await dos.goto(`${ruta}/mes`);
    await expect(dos.getByText('Solo quien administra la comunidad oficial ve este resumen')).toBeVisible();
    await expect(dos.getByText('Todavía pocos para mostrar: aquí va lo que se arme')).toHaveCount(0);
  } finally {
    await base.from('comunidades').delete().eq('id', comunidad!.id);
  }
});
