/**
 * RECORRIDO BLOQUEAR EN UN PRESENCIAL (s46-3): Uno bloqueó a Dos y los dos van al mismo encuentro en persona.
 *   Uno ve la línea privada "Va a estar alguien que bloqueaste" con "Ya no voy" y "Contarle a DORA";
 *   "Quiénes van" sigue mostrando a Dos (regla de fuego). Dos no ve nada de eso.
 *   Al final se quita el bloqueo y el encuentro queda cancelado: la base queda como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const enHoras = (desde: number, horas: number) => new Date(desde + horas * 3_600_000).toISOString();

test('Bloquear en un presencial · solo quien bloqueó ve la línea y "Quiénes van" no cambia', async ({ browser }) => {
  const [UNO, DOS, TRES] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre, TRES.nombre]);
  const idDe = (nombre: string) => perfiles!.find((p) => p.nombre === nombre)!.id as string;
  const { data: lugar, error: errorLugar } = await base.from('lugares').insert({
    nombre: 'Parque con bloqueo de prueba', tipo: 'municipal', direccion: 'Avenida de prueba 4-10, Zona 1', zona: 'Zona 1',
    latitud: 14.6349, longitud: -90.5069,
  }).select('id').single();
  expect(errorLugar).toBeNull();
  const ahora = Date.now();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: 'Caminata con bloqueo de prueba', modalidad: 'presencial', inicia_en: enHoras(ahora, 48), cierra_en: enHoras(ahora, 23),
    minimo: 5, lugar_id: lugar!.id, organizador_id: idDe(UNO.nombre),
  }).select('id').single();
  expect(error).toBeNull();
  expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
  for (const p of [UNO, DOS, TRES]) {
    const fila = { evento_id: ganas!.id, perfil_id: idDe(p.nombre) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
  }
  expect((await base.from('bloqueos').insert({ quien_bloquea: idDe(UNO.nombre), bloqueada: idDe(DOS.nombre) })).error).toBeNull();

  const linea = (pagina: Page) => pagina.getByRole('region', { name: 'Alguien que bloqueaste' });
  const uno = await (await browser.newContext({ storageState: sesionDe(UNO) })).newPage();
  const dos = await (await browser.newContext({ storageState: sesionDe(DOS) })).newPage();
  const url = `/eventos/${ganas!.id}`;
  try {
    await uno.goto(url);
    await expect(linea(uno).getByText('Va a estar alguien que bloqueaste.')).toBeVisible();
    await expect(linea(uno).getByRole('button', { name: 'Ya no voy' })).toBeVisible();
    await expect(linea(uno).getByRole('link', { name: 'Contarle a DORA' })).toHaveAttribute('href', /^mailto:/);
    await expect(uno.getByRole('button', { name: 'Ya no voy' })).toHaveCount(1); // no se repite abajo
    // Dos sigue en "Quiénes van" (las personas de prueba comparten primer nombre: se busca su enlace).
    await expect(uno.getByRole('list', { name: 'Quiénes van' }).locator(`a[href="/personas/${idDe(DOS.nombre)}"]`)).toBeVisible();
    await uno.screenshot({ path: path.join(CARPETA_CAPTURAS, 'bloquear-presencial.png'), fullPage: true });
    await sinDesborde(uno);

    await dos.goto(url);
    await expect(dos.getByRole('list', { name: 'Quiénes van' })).toBeVisible();
    await expect(linea(dos)).toHaveCount(0);
    await expect(dos.getByText('Va a estar alguien que bloqueaste.')).toHaveCount(0);
  } finally {
    await Promise.all([uno, dos].map((p) => p.context().close()));
    await base.from('bloqueos').delete().eq('quien_bloquea', idDe(UNO.nombre)).eq('bloqueada', idDe(DOS.nombre));
    await base.from('eventos').update({ cancelado: true }).eq('id', ganas!.id);
  }
});
