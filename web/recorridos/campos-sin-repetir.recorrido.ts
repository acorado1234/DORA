/**
 * RECORRIDO "CAMPOS SIN REPETIR" (p20261217-ids-de-formularios): Next deja escondida la pantalla de la que venís, así que
 *   dos formularios pueden estar a la vez en la página. Dos va de su perfil a "Nueva comunidad" y del formulario de ganas
 *   a la página de un encuentro suyo, siempre tocando enlaces: ningún campo repite id, cada etiqueta abre el campo que se
 *   ve y los mensajes de error quedan ligados a su campo (lo que oye quien usa lector de pantalla).
 *   También los colores de una comunidad: se eligen por su nombre ("Lila"), nunca por su código, y al editar sale marcado
 *   el guardado o, si no eligió, el color con que se ve.
 *   No guarda ni publica nada; la comunidad y las ganas de prueba nacen y se quitan aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { FALTA_COSTO, PREGUNTA_COSTO } from '../src/dominio/costo';
import { baseLocal, horasDesdeAhora, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const TITULO = 'Dibujo al aire libre (prueba)';

/** Los dos formularios están en la página (dos escondido) y ningún campo comparte id con otro. */
async function sinIdsRepetidos(pagina: Page, campoQueEstaEnLosDos: string) {
  await expect(pagina.locator(`[name="${campoQueEstaEnLosDos}"]`)).toHaveCount(2);
  const ids = await pagina.locator('input[id], select[id], textarea[id]').evaluateAll((campos) => campos.map((c) => c.id));
  expect(ids.filter((id, i) => ids.indexOf(id) !== i), 'ids repetidos').toEqual([]);
}

/** Tocar cada etiqueta que se ve enfoca un campo que también se ve, en su mismo formulario. */
async function cadaEtiquetaAbreSuCampo(pagina: Page, cuantasMinimo: number) {
  let cuantas = 0;
  for (const formulario of await pagina.locator('form:visible').all()) {
    for (const etiqueta of await formulario.locator('label[for]').all()) {
      await etiqueta.click();
      const enfocado = formulario.locator(':focus');
      await expect(enfocado, await etiqueta.innerText()).toBeVisible();
      await expect(enfocado).toHaveId((await etiqueta.getAttribute('for'))!);
      cuantas++;
    }
  }
  expect(cuantas).toBeGreaterThanOrEqual(cuantasMinimo);
}

/** Los 8 colores se oyen por su nombre, sin códigos, y solo está marcado el que se espera. */
async function coloresConNombre(pagina: Page, marcado: string) {
  const colores = pagina.getByRole('group', { name: 'Color', exact: true }).getByRole('radio');
  await expect(colores).toHaveCount(8);
  for (const color of await colores.all()) {
    await expect(color).toHaveAccessibleName(/^[^#]+$/);
    await expect(color).toBeChecked({ checked: (await color.getAttribute('aria-label')) === marcado });
  }
}

test('Campos sin repetir: dos formularios a la vez, cada etiqueta y cada error con su campo', async ({ browser }) => {
  const [, DOS, TRES, CUATRO] = PERSONAS;
  const base = baseLocal();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [DOS, TRES, CUATRO].map((p) => p.nombre));
  const idDeDos = perfiles!.find((p) => p.nombre === DOS.nombre)!.id as string;
  const slug = `campos-sin-repetir-${Date.now().toString(36)}`;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug, nombre: 'Dibujo de prueba', tipo: 'abierta', area: 'lenguaje', departamento: 'Guatemala', color: '#F28FB0', creada_por: idDeDos }).select('id').single();
  expect(error).toBeNull();
  let ganas: string | null = null;

  const dos = await (await browser.newContext({ storageState: sesionDe(DOS), viewport: { width: 390, height: 844 } })).newPage();
  try {
    // Con 3 miembros la comunidad nace y se pueden tirar ganas.
    for (const { id } of perfiles!) {
      expect((await base.from('miembros').upsert({ comunidad_id: comunidad!.id, perfil_id: id }, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    const horas = horasDesdeAhora();
    const { data: evento, error: errorGanas } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', inicia_en: horas(96), cierra_en: horas(72), minimo: 5, duracion_min: 60,
      lugar_id: lugar!.id, organizador_id: idDeDos, comunidad_id: comunidad!.id, proposito: 'Dibujar en grupo, para quien quiera empezar.',
    }).select('id').single();
    expect(errorGanas).toBeNull();
    ganas = evento!.id as string;
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas).neq('revision', 'no_requiere')).error).toBeNull();

    // Del perfil a "Nueva comunidad": los dos piden "nombre".
    await dos.goto('/perfil');
    await expect(dos.getByLabel('Tu nombre')).toBeVisible();
    await dos.getByRole('navigation').getByRole('link', { name: 'Tengo ganas de…' }).click();
    await dos.locator('a[href="/comunidades/nueva"]:visible').first().click();
    await expect(dos.getByText('¿Qué querés juntar?')).toBeVisible();
    await sinIdsRepetidos(dos, 'nombre');
    await cadaEtiquetaAbreSuCampo(dos, 3);
    await coloresConNombre(dos, 'Turquesa');
    await dos.getByRole('radio', { name: 'Lila', exact: true }).check();
    await coloresConNombre(dos, 'Lila');
    const nombre = dos.getByRole('textbox', { name: 'Nombre', exact: true });
    await expect(nombre).toHaveAccessibleDescription('');
    await dos.getByRole('button', { name: 'Crear comunidad' }).click();
    await expect(nombre).toHaveAttribute('aria-invalid', 'true');
    await expect(nombre).toHaveAccessibleDescription(/\S/);
    await expect(dos.getByLabel('¿De qué se trata?')).toHaveAccessibleDescription(/\S/);
    await sinDesborde(dos);
    await capturar(dos, 'campos-sin-repetir-1-comunidad');

    // Al editar una comunidad que ya existe sale marcado el color que tiene guardado.
    await dos.goto(`/comunidades/${slug}/editar`);
    await coloresConNombre(dos, 'Rosado');

    // Si nunca eligió color, sale marcado el color con que se ve: guardar otro cambio no se lo cambia.
    expect((await base.from('comunidades').update({ color: null }).eq('id', comunidad!.id)).error).toBeNull();
    await dos.goto(`/comunidades/${slug}/editar`);
    await coloresConNombre(dos, 'Azul claro');
    await sinDesborde(dos);

    // Del formulario de ganas a la página de un encuentro suyo: los dos piden "punto de encuentro" y "hace falta".
    await dos.goto(`/comunidades/${slug}/eventos/nuevo`);
    await expect(dos.getByRole('heading', { name: '¿Qué te gustaría hacer?' })).toBeVisible();
    await cadaEtiquetaAbreSuCampo(dos, 9);
    await dos.getByRole('button', { name: 'Publicar' }).click();
    const errorDe = (etiqueta: string) => expect(dos.getByLabel(etiqueta, { exact: true })).toHaveAccessibleDescription(/\S/);
    for (const etiqueta of ['Nombre', 'Lugar', 'Día', 'Hora']) await errorDe(etiqueta);
    // Lo que se gasta no trae nada elegido: el grupo dice qué falta, y el que está bien no dice ningún error.
    await expect(dos.getByRole('group', { name: PREGUNTA_COSTO })).toHaveAccessibleDescription(new RegExp(`^${FALTA_COSTO}`));
    await expect(dos.getByRole('group', { name: '¿Dónde?' })).toHaveAccessibleDescription('');
    await capturar(dos, 'campos-sin-repetir-3-falta-costo');
    await sinDesborde(dos);
    await dos.getByRole('link', { name: 'Volver', exact: true }).click();
    await dos.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {}); // la celebración de "nació"
    await dos.locator(`a[href="/eventos/${ganas}"]:visible`).first().click();
    await dos.getByRole('button', { name: 'Editar', exact: true }).click();
    await sinIdsRepetidos(dos, 'puntoEncuentro');
    await sinIdsRepetidos(dos, 'haceFalta');
    await cadaEtiquetaAbreSuCampo(dos, 4);
    await sinDesborde(dos);
    await capturar(dos, 'campos-sin-repetir-2-encuentro');
  } finally {
    await dos.context().close();
    if (ganas) await base.from('eventos').delete().eq('id', ganas);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
  }
});
