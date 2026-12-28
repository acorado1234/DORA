/**
 * RECORRIDO "¿SEGUIMOS?" (s71-2): una comunidad de prueba con 2 encuentros armados de Uno, el último hace
 *   15 días (con 3 llegadas verificadas) y nada por venir. Uno abre su comunidad y ve "¿Armamos el …?" con
 *   "Armar" y "Ahora no"; en la campana le quedó "¿Armamos otra vez …?", que lleva a esa tarjeta. "Armar" abre
 *   "Tengo ganas de…" ya llenado y no publica nada. "Ahora no" la esconde; con un segundo "Ahora no" (una semana
 *   después) DORA le ofrece que lo arme otra persona. Dos, que es miembro pero no organiza, no ve nada.
 *   Captura seguimos.png a 390 px sin desbordes.
 */
import { expect, test, type Browser } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS, sesionDe, type Persona } from './personas';

const [UNO, DOS] = PERSONAS;
const NOMBRE = 'Ajedrez de prueba callada';
const TITULO = 'Ajedrez de prueba del parque';
const DIA_MS = 24 * 3_600_000;

/** Abre la comunidad y cierra la celebración de "nació" (sale una vez por miembro y tapa la pantalla). */
async function abrir(browser: Browser, p: Persona, enlace: string) {
  const pagina = await (await browser.newContext({ storageState: sesionDe(p) })).newPage();
  await pagina.goto(enlace);
  await pagina.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
  return pagina;
}

test('¿Seguimos?: quien organiza ve la tarjeta y la campana, arma ya llenado, y con dos "Ahora no" se le ofrece pasar la batuta', async ({ browser }) => {
  test.setTimeout(120_000);
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();

  const { data: comunidad, error } = await base.from('comunidades').insert({
    slug: `seguimos-prueba-${Date.now()}`, nombre: NOMBRE, tipo: 'abierta', area: 'arte', creada_por: idDe(UNO),
  }).select('id, slug').single();
  expect(error).toBeNull();
  const eventos: string[] = [];
  try {
    for (const p of PERSONAS) {
      // Quien la crea ya entra como miembro: upsert para no chocar con esa fila.
      const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
      expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }

    // Dos encuentros virtuales de Uno, armados a futuro con los 5 y corridos al pasado: hace 22 y 15 días.
    for (const dias of [22, 15]) {
      const { data: ganas, error: errorGanas } = await base.from('eventos').insert({
        titulo: TITULO, modalidad: 'virtual', inicia_en: horas(96), cierra_en: horas(72), minimo: 5, duracion_min: 60,
        organizador_id: idDe(UNO), comunidad_id: comunidad!.id,
      }).select('id').single();
      expect(errorGanas).toBeNull();
      eventos.push(ganas!.id);
      expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
      for (const p of PERSONAS) {
        const fila = { evento_id: ganas!.id, perfil_id: idDe(p) };
        expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
      }
      const armado = { perfil_id: idDe(UNO), tipo: 'se_armo', evento_id: ganas!.id };
      expect((await base.from('avisos').upsert(armado, { onConflict: 'perfil_id,evento_id,tipo', ignoreDuplicates: true })).error).toBeNull();
      const iniciaEn = new Date(Date.now() - dias * DIA_MS).toISOString();
      expect((await base.from('eventos').update({ inicia_en: iniciaEn, cierra_en: iniciaEn }).eq('id', ganas!.id)).error).toBeNull();
    }
    const ultimo = eventos[1];
    for (const p of PERSONAS.slice(1, 4)) {
      expect((await base.from('llegadas').insert({ evento_id: ultimo, perfil_id: idDe(p), verificada: true })).error).toBeNull();
    }

    const enlace = `/comunidades/${comunidad!.slug}`;
    const uno = await abrir(browser, UNO, enlace);
    const tarjeta = uno.locator('[data-prueba="seguimos"]');
    await expect(tarjeta).toContainText(`En ${NOMBRE} fueron 3 la última vez. ¿Armamos el`);
    await expect(tarjeta.getByRole('link', { name: 'Armar' })).toHaveAttribute('href', `${enlace}/eventos/nuevo?repetir=${ultimo}`);
    await tarjeta.scrollIntoViewIfNeeded();
    await capturar(uno, 'seguimos');
    await sinDesborde(uno);

    // La campana: el aviso lleva a la tarjeta de la comunidad.
    await uno.goto('/avisos');
    await expect(uno.getByRole('link', { name: new RegExp(`¿Armamos otra vez ${TITULO}\\?`) }).first()).toHaveAttribute('href', `${enlace}#seguimos`);

    // "Armar": el formulario llega lleno y no se publicó nada.
    await uno.goto(enlace);
    await tarjeta.getByRole('link', { name: 'Armar' }).click();
    await expect(uno.locator('input[name="titulo"]')).toHaveValue(TITULO);
    const { count } = await base.from('eventos').select('id', { count: 'exact', head: true }).eq('comunidad_id', comunidad!.id);
    expect(count).toBe(2);

    // "Ahora no" la esconde; una semana después vuelve, y el segundo "Ahora no" ofrece pasar la batuta.
    await uno.goto(enlace);
    await tarjeta.getByRole('button', { name: 'Ahora no' }).click();
    await expect(tarjeta).toHaveCount(0);
    const haceOcho = new Date(Date.now() - 8 * DIA_MS).toISOString();
    expect((await base.from('seguimos_ahora_no').update({ creado: haceOcho }).eq('comunidad_id', comunidad!.id)).error).toBeNull();
    await uno.reload();
    await tarjeta.getByRole('button', { name: 'Ahora no' }).click();
    await expect(tarjeta).toContainText('¿Querés que lo arme otra persona?');
    await expect(tarjeta.getByRole('link', { name: 'Mejor lo armo yo' })).toHaveAttribute('href', `${enlace}/eventos/nuevo?repetir=${ultimo}`);
    await expect(tarjeta.getByRole('link', { name: 'Mandar al grupo' })).toBeVisible();
    await sinDesborde(uno);

    // Dos es miembro pero no organiza: no ve nada.
    const dos = await abrir(browser, DOS, enlace);
    await expect(dos.getByText(NOMBRE).first()).toBeVisible();
    await expect(dos.locator('[data-prueba="seguimos"]')).toHaveCount(0);

    for (const pagina of [uno, dos]) await pagina.context().close();
  } finally {
    if (eventos.length) await base.from('eventos').delete().in('id', eventos);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
  }
});
