/**
 * RECORRIDO TU CIELO (s18-1 parte 2): dos comunidades abiertas de prueba con Uno, Dos, Tres y Cinco.
 *   Cinco abre su perfil y ve "Tu cielo": sus comunidades como estrellas, con su nombre y una línea entre las dos
 *   (Uno, Dos y Tres están en ambas). Nunca aparece el nombre de una persona ni una cifra de quién llegó.
 *   Captura cielo.png a 390 px. Al final se borran las dos comunidades.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe, type Persona } from './personas';

const NOMBRES = ['Cielo de prueba Norte', 'Cielo de prueba Sur'];

test('Tu cielo · tus comunidades como estrellas, sin personas', async ({ browser }) => {
  const [UNO, DOS, TRES, , CINCO] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const { data: comunidades, error } = await base.from('comunidades').insert(NOMBRES.map((nombre, i) => ({
    slug: `cielo-prueba-${i}-${Date.now()}`, nombre, tipo: 'abierta', area: 'lenguaje', departamento: 'Sololá',
  }))).select('id');
  expect(error).toBeNull();
  const ids = comunidades!.map((c) => c.id);
  const contexto = await browser.newContext({ storageState: sesionDe(CINCO) });
  try {
    const miembros = ids.flatMap((comunidad_id) => [UNO, DOS, TRES, CINCO].map((p) => ({ comunidad_id, perfil_id: idDe(p) })));
    expect((await base.from('miembros').upsert(miembros, { onConflict: 'comunidad_id,perfil_id' })).error).toBeNull();

    const cinco = await contexto.newPage();
    await cinco.goto('/perfil');
    const cielo = cinco.getByRole('region', { name: 'Tu cielo' });
    await expect(cielo).toBeVisible();
    for (const nombre of NOMBRES) await expect(cielo.getByText(nombre, { exact: true })).toBeVisible();
    await expect(cielo.getByRole('img', { name: 'Tus comunidades como estrellas' })).toBeVisible();
    expect(await cielo.locator('line').count()).toBeGreaterThan(0);
    await expect(cielo.getByText(/tranquila esta semana|se movió esta semana|brilla esta semana/).first()).toBeVisible();
    for (const p of PERSONAS) await expect(cielo.getByText(p.nombre)).toHaveCount(0);
    await expect(cielo.getByRole('link', { name: 'Ver comunidades cerca' })).toHaveCount(0);
    await cielo.scrollIntoViewIfNeeded();
    await capturar(cinco, 'cielo');
    await sinDesborde(cinco);
  } finally {
    await contexto.close();
    await base.from('comunidades').delete().in('id', ids);
  }
});
