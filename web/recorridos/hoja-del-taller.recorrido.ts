/**
 * RECORRIDO "HOJA DEL TALLER" (s76-1): /taller/CODIGO/hoja, la página para imprimir y pegar en el salón, sin cuenta.
 *   Muestra el nombre del taller, el QR de /taller/CODIGO, el enlace escrito y los 3 pasos.
 *   No tiene ninguna cifra ni el nombre de una persona (ni "entraron" ni "Faltan N").
 *   Impresa (emulateMedia print), el botón Imprimir no sale. Taller apagado o código inexistente: "Este taller ya no está activo".
 *   Foto a 390 px y otra de la versión impresa. Crea su taller y sus ganas y lo deja todo como estaba.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const GANAS = 'Café de la hoja de prueba';
const NOMBRE = 'IA · Colegio de la hoja';
const CODIGO = 'HOJA2627';
const RUTA = `/taller/${CODIGO}/hoja`;

async function sinCifrasNiPersonas(pagina: Page) {
  const texto = await pagina.locator('main').innerText();
  for (const p of PERSONAS) expect(texto, 'la hoja muestra a una persona').not.toContain(p.nombre);
  expect(texto).not.toMatch(/entraron|Faltan?\s\d|Se armó/);
  const enlace = await pagina.getByText(/\/taller\/HOJA2627$/).innerText();
  const cifras = texto.replace(enlace, '').match(/\d+/g) ?? [];
  expect(cifras, 'la hoja tiene números fuera de los pasos').toEqual(['5']);
}

test('/taller/CODIGO/hoja · QR, enlace y 3 pasos, para imprimir, sin cifras ni personas', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const organiza = perfiles!.find((f) => f.nombre === PERSONAS[0].nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();

  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: GANAS, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(30), cierra_en: enHoras(2), minimo: 5, organizador_id: organiza,
  }).select('id').single();
  expect(error).toBeNull();
  const telefono = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    const { data: taller, error: errorTaller } = await base.from('talleres')
      .insert({ codigo: CODIGO, nombre: NOMBRE, evento_id: ganas!.id, creado_por: organiza }).select('id').single();
    expect(errorTaller).toBeNull();

    const hoja = await telefono.newPage();
    await hoja.goto(RUTA.toLowerCase());
    await expect(hoja.getByRole('heading', { name: NOMBRE })).toBeVisible();
    await expect(hoja.getByRole('img', { name: /QR para entrar a .*\/taller\/HOJA2627$/ })).toBeVisible();
    await expect(hoja.getByText(/\/taller\/HOJA2627$/)).toBeVisible();
    await expect(hoja.getByRole('list', { name: 'Cómo entrar' }).getByRole('listitem')).toHaveCount(3);
    await expect(hoja.getByRole('button', { name: 'Imprimir' })).toBeVisible();
    await sinCifrasNiPersonas(hoja);
    await capturarPantalla(hoja, 'hoja-del-taller');
    await sinDesborde(hoja);

    // Impresa: sin el botón; el QR y los pasos siguen ahí.
    await hoja.emulateMedia({ media: 'print' });
    await expect(hoja.getByRole('button', { name: 'Imprimir' })).toBeHidden();
    await expect(hoja.getByRole('img', { name: /QR para entrar/ })).toBeVisible();
    await expect(hoja.getByRole('list', { name: 'Cómo entrar' })).toBeVisible();
    await capturarPantalla(hoja, 'hoja-del-taller-impresa');
    await hoja.emulateMedia({ media: 'screen' });

    // Apagado o inexistente: lo dice, sin QR.
    expect((await base.from('talleres').update({ activo: false }).eq('id', taller!.id)).error).toBeNull();
    await hoja.goto(RUTA);
    await expect(hoja.getByRole('heading', { name: 'Este taller ya no está activo' })).toBeVisible();
    await expect(hoja.getByRole('img', { name: /QR para entrar/ })).toHaveCount(0);
    await hoja.goto('/taller/NOEXISTE/hoja');
    await expect(hoja.getByRole('heading', { name: 'Este taller ya no está activo' })).toBeVisible();
    await sinDesborde(hoja);
  } finally {
    await telefono.close();
    await base.from('talleres').delete().eq('codigo', CODIGO);
    expect((await base.from('eventos').delete().eq('id', ganas!.id)).error).toBeNull();
  }
});
