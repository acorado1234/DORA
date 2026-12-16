/**
 * RECORRIDO "¿SE ARMÓ?" (t04): alguien vio el video de ayer y abre el enlace hoy, sin cuenta.
 *   Con 5 llegadas verificadas ve "¡Se armó!" y "Llegaron 5"; con 2 personas ve "No se armó" y cuántas faltaron.
 *   Nunca nombres ni el lugar exacto. "Ver lo que se está armando" abre /se-arma sin pedir cuenta.
 *   Crea sus propias ganas pasadas y las borra al final.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const TITULO = 'Fútbol de ayer de prueba';

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

async function soloNumeros(pagina: Page) {
  await expect(pagina.getByRole('heading', { name: TITULO })).toBeVisible();
  await expect(pagina.getByText(LUGAR_DE_PRUEBA)).toHaveCount(0);
  for (const { nombre } of PERSONAS) await expect(pagina.getByText(nombre)).toHaveCount(0);
  await expect(pagina.getByRole('button', { name: 'Yo también' })).toHaveCount(0);
}

test('¿Se armó? · el enlace de unas ganas pasadas cuenta el resultado', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (n: number) => perfiles!.find((p) => p.nombre === PERSONAS[n].nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const creadas: string[] = [];

  /** Unas ganas que fueron ayer, a las que se sumaron y llegaron (verificadas) las primeras `cuantas` personas. */
  async function ganasDeAyer(cuantas: number): Promise<string> {
    const { data, error } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(96), cierra_en: enHoras(48), minimo: 5, organizador_id: idDe(0),
    }).select('id').single();
    expect(error).toBeNull();
    const id = data!.id;
    creadas.push(id);
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', id).neq('revision', 'no_requiere')).error).toBeNull();
    const filas = Array.from({ length: cuantas }, (_, n) => ({ evento_id: id, perfil_id: idDe(n) }));
    for (const fila of filas) {
      expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    expect((await base.from('eventos').update({ inicia_en: enHoras(-24), cierra_en: enHoras(-48) }).eq('id', id)).error).toBeNull();
    expect((await base.from('llegadas').insert(filas.map((fila) => ({ ...fila, verificada: true })))).error).toBeNull();
    return id;
  }

  const contexto = await browser.newContext();
  try {
    const visita = await contexto.newPage();
    await visita.goto(`/eventos/${await ganasDeAyer(5)}`);
    await expect(visita.getByText('¡Se armó!')).toBeInViewport();
    await expect(visita.getByText('Llegaron 5 personas')).toBeInViewport();
    await soloNumeros(visita);
    await capturar(visita, 'se-armo-si');
    await sinDesborde(visita);

    await visita.goto(`/eventos/${await ganasDeAyer(2)}`);
    await expect(visita.getByText('No se armó')).toBeInViewport();
    await expect(visita.getByText(/^Esta vez (faltó 1 persona|faltaron \d personas)$/)).toBeInViewport();
    await soloNumeros(visita);
    await capturar(visita, 'se-armo-no');
    await sinDesborde(visita);

    await expect(visita.getByRole('link', { name: 'Tengo ganas de algo así' })).toHaveAttribute('href', '/ganas/nueva');
    await visita.getByRole('link', { name: 'Ver lo que se está armando' }).click();
    await expect(visita).toHaveURL(/\/se-arma$/);
  } finally {
    await contexto.close();
    for (const id of creadas) expect((await base.from('eventos').delete().eq('id', id)).error).toBeNull();
  }
});
