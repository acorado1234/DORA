/**
 * RECORRIDO "PANTALLA DEL TALLER" (s70-2): en el salón se proyecta /taller/CODIGO/pantalla, sin cuenta.
 *   Con menos de 5 entrados dice "Escaneá el QR" (la base esconde el número) y el "Faltan N" de las ganas.
 *   Entran 5 personas de prueba por el taller y, sin recargar, a los 10 s dice "Ya entraron 5".
 *   En ningún momento sale el nombre de una persona. Al apagar el taller, la misma pantalla dice "Este taller ya no está activo".
 *   Fotos a 1280 px (el proyector) y a 390 px (un teléfono). Crea su taller y sus ganas y lo deja todo como estaba.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const GANAS = 'Café de la pantalla de prueba';
const NOMBRE = 'IA · Colegio de la pantalla';
const CODIGO = 'PANTA26';
const RUTA = `/taller/${CODIGO}/pantalla`;
const REFRESCO_MS = 16_000;

async function sinNombresDePersonas(pagina: Page) {
  const texto = await pagina.locator('body').innerText();
  for (const p of PERSONAS) expect(texto, 'la pantalla muestra a una persona').not.toContain(p.nombre);
}

test('/taller/CODIGO/pantalla · QR, contador en vivo y "Faltan N", sin personas', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const ids = PERSONAS.map((p) => perfiles!.find((f) => f.nombre === p.nombre)!.id);
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: origenesDeAntes } = await base.from('origen_de_perfil').select('*').in('perfil_id', ids);

  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: GANAS, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(30), cierra_en: enHoras(2), minimo: 5, organizador_id: ids[0],
  }).select('id').single();
  expect(error).toBeNull();
  const proyector = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const telefono = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    expect((await base.from('inscripciones').insert({ evento_id: ganas!.id, perfil_id: ids[0] })).error).toBeNull();
    const { data: taller, error: errorTaller } = await base.from('talleres')
      .insert({ codigo: CODIGO, nombre: NOMBRE, evento_id: ganas!.id, creado_por: ids[0] }).select('id').single();
    expect(errorTaller).toBeNull();

    const salon = await proyector.newPage();
    await salon.goto(RUTA.toLowerCase());
    await expect(salon.getByRole('heading', { name: NOMBRE })).toBeVisible();
    await expect(salon.getByRole('img', { name: /QR para entrar a .*\/taller\/PANTA26$/ })).toBeVisible();
    await expect(salon.getByText('Escaneá el QR')).toBeVisible();
    await expect(salon.getByText(GANAS)).toBeVisible();
    await expect(salon.getByText(/^Faltan? \d+$/)).toBeVisible();
    await sinNombresDePersonas(salon);

    // Entran 5 por el enlace del taller: la pantalla lo cuenta sola, sin recargar.
    await base.from('origen_de_perfil').delete().in('perfil_id', ids);
    const entradas = ids.map((perfil_id) => ({ perfil_id, llego_de: 'taller', taller_id: taller!.id }));
    expect((await base.from('origen_de_perfil').insert(entradas)).error).toBeNull();
    await expect(salon.getByText('Ya entraron 5')).toBeVisible({ timeout: REFRESCO_MS });
    await expect(salon.getByText('Esperando…')).toHaveCount(0);
    await sinNombresDePersonas(salon);
    await capturarPantalla(salon, 'pantalla-taller-proyector');

    const enMano = await telefono.newPage();
    await enMano.goto(RUTA);
    await expect(enMano.getByText('Ya entraron 5')).toBeVisible();
    await sinNombresDePersonas(enMano);
    await capturarPantalla(enMano, 'pantalla-taller');
    await sinDesborde(enMano);

    // Al apagar el taller, la pantalla abierta lo dice sola; un código que no existe, igual.
    expect((await base.from('talleres').update({ activo: false }).eq('id', taller!.id)).error).toBeNull();
    await expect(salon.getByRole('heading', { name: 'Este taller ya no está activo' })).toBeVisible({ timeout: REFRESCO_MS });
    await enMano.goto('/taller/NOEXISTE/pantalla');
    await expect(enMano.getByRole('heading', { name: 'Este taller ya no está activo' })).toBeVisible();
    await sinDesborde(enMano);
  } finally {
    for (const c of [proyector, telefono]) await c.close();
    await base.from('origen_de_perfil').delete().in('perfil_id', ids);
    if (origenesDeAntes?.length) await base.from('origen_de_perfil').insert(origenesDeAntes);
    await base.from('talleres').delete().eq('codigo', CODIGO);
    expect((await base.from('eventos').delete().eq('id', ganas!.id)).error).toBeNull();
  }
});
