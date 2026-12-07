/**
 * RECORRIDO BLOQUEAR (s46-2): Uno abre el perfil de Dos, toca "Bloquear a Dos", lee la frase y confirma.
 *   Uno ve "Bloqueaste a esta persona" con "Desbloquear"; Dos ya no ve el perfil de Uno (página de "no encontrado").
 *   En Tu perfil, Uno ve a Dos en "Personas que bloqueaste" (solo primer nombre), desbloquea y Dos vuelve a ver a Uno.
 *   Al final no queda ningún bloqueo: la base queda como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas, por eso se llama perfil-bloquear.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';
import { primerNombre } from '../src/dominio/perfiles';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('Bloquear · Uno bloquea a Dos, Dos deja de verlo y Uno desbloquea', async ({ browser }) => {
  const [UNO, DOS] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, DOS.nombre]);
  const idDe = (nombre: string) => perfiles!.find((p) => p.nombre === nombre)!.id as string;
  const nombreDos = primerNombre(DOS.nombre);

  const uno = await (await browser.newContext({ storageState: sesionDe(UNO) })).newPage();
  const dos = await (await browser.newContext({ storageState: sesionDe(DOS) })).newPage();
  try {
    await uno.goto(`/personas/${idDe(DOS.nombre)}`);
    await uno.getByRole('button', { name: `Bloquear a ${nombreDos}` }).click();
    const confirmar = uno.getByRole('region', { name: `Bloquear a ${nombreDos}` });
    await expect(confirmar.getByText('No vas a ver lo suyo y no va a ver lo tuyo. No se entera.')).toBeVisible();
    await uno.screenshot({ path: path.join(CARPETA_CAPTURAS, 'bloquear-confirmar.png'), fullPage: true });
    await sinDesborde(uno);
    await confirmar.getByRole('button', { name: 'Sí, bloquear' }).click();
    await expect(uno.getByText('Bloqueaste a esta persona')).toBeVisible();
    await expect(uno.getByRole('button', { name: 'Desbloquear' })).toBeVisible();

    await dos.goto(`/personas/${idDe(UNO.nombre)}`);
    await expect(dos.getByRole('link', { name: 'Ir a Inicio' })).toBeVisible();

    await uno.goto('/perfil');
    const lista = uno.getByRole('region', { name: 'Personas que bloqueaste' });
    await expect(lista.getByText(nombreDos, { exact: true })).toBeVisible();
    await expect(uno.getByText(DOS.nombre)).toHaveCount(0); // nunca el nombre completo
    await sinDesborde(uno);
    await lista.getByRole('button', { name: 'Desbloquear' }).click();
    await expect(uno.getByRole('region', { name: 'Personas que bloqueaste' })).toHaveCount(0);

    await dos.goto(`/personas/${idDe(UNO.nombre)}`);
    await expect(dos.getByRole('heading', { name: primerNombre(UNO.nombre), exact: true })).toBeVisible();
  } finally {
    await base.from('bloqueos').delete().in('quien_bloquea', [idDe(UNO.nombre), idDe(DOS.nombre)]);
    await uno.context().close();
    await dos.context().close();
  }
});
