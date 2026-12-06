/**
 * RECORRIDO NOCHE VIVA (pedido de Adrián, 5 dic · a20261205diseno): cada pantalla que pasa al diseño
 * "Noche viva" deja aquí su captura a 390 px y su revisión de desborde.
 *   1/5 Cerca (s44-1): Dos tira unas ganas en una comunidad de Deporte; Uno abre Inicio y ve "Cerca"
 *   con esa tarjeta encendida (la luz de su interés en el borde).
 *   Al final, las ganas de prueba se cancelan: así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas, su lugar y su comunidad de prueba.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const enHoras = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

test('Noche viva · 1/5 Cerca con la tarjeta encendida por interés', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre]);
  const idDe = (nombre: string) => perfiles!.find((f) => f.nombre === nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: comunidad } = await base.from('comunidades').select('id').eq('slug', 'redes-de-prueba').maybeSingle();
  if (comunidad) {
    const fila = { comunidad_id: comunidad.id, perfil_id: idDe(DOS.nombre) };
    expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Noche viva de prueba', modalidad: 'presencial', inicia_en: enHoras(30), cierra_en: enHoras(5), minimo: 5,
    duracion_min: 120, lugar_id: lugar!.id, organizador_id: idDe(DOS.nombre), comunidad_id: comunidad?.id ?? null,
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();

  const contexto = await browser.newContext({ storageState: sesionDe(UNO) });
  const uno = await contexto.newPage();
  try {
    await uno.goto('/inicio');
    await expect(uno.getByRole('heading', { name: 'Cerca', exact: true })).toBeVisible();
    const tarjeta = uno.getByRole('link', { name: /Noche viva de prueba/ }).first();
    await expect(tarjeta).toBeVisible();
    // Encendida: lleva la luz de su interés en --c (nunca un botón).
    expect(await tarjeta.evaluate((t) => (t as HTMLElement).style.getPropertyValue('--c'))).not.toBe('');
    await uno.screenshot({ path: path.join(CARPETA_CAPTURAS, 'cerca-noche-viva.png'), fullPage: true });
    await sinDesborde(uno);
  } finally {
    await base.from('eventos').update({ cancelado: true }).eq('id', ganas!.id);
    await contexto.close();
  }
});
