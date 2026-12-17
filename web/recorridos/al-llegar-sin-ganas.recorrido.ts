/**
 * RECORRIDO "/SE-ARMA SIN GANAS": alguien llega del enlace de la bio y todavía no hay ninguna ganas abierta.
 *   Ve ideas de DORA (marcadas "Idea", nunca como ganas de alguien). Solo mirar no guarda adónde volver.
 *   Toca "Armarlas" → entra → su perfil → "Tengo ganas de…" recuerda la idea que eligió.
 *   Corre de los primeros (los archivos van por orden alfabético): después ya hay ganas de otros recorridos.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { ideasParaPersona } from '../src/dominio/ideas';
import { baseLocal, CARPETA_CAPTURAS, entrarConCorreo, type Persona } from './personas';

const VEINTIOCHO: Persona = { numero: 28, nombre: 'Prueba Veintiocho', correo: 'prueba28@dora.test' };

async function capturar(pagina: Page, nombre: string) {
  await pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`) });
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('/se-arma sin ganas · elige una idea sin cuenta y la idea lo espera después de entrar', async ({ browser }) => {
  const base = baseLocal();
  const { data: abiertas, error } = await base.rpc('ganas_por_armarse');
  expect(error).toBeNull();
  expect(abiertas ?? [], 'este recorrido va antes de los que crean ganas: revisá que su nombre siga quedando de primero').toEqual([]);

  const contexto = await browser.newContext();
  try {
    const visita = await contexto.newPage();
    await visita.goto('/se-arma', { waitUntil: 'networkidle' });
    await expect(visita.getByRole('heading', { name: 'Todavía no hay ganas abiertas' })).toBeVisible();
    const ideas = visita.getByRole('region', { name: 'Ideas para esta semana' });
    await expect(ideas.getByText('Idea', { exact: true })).toHaveCount(5);
    await expect(ideas.getByText(/Faltan?|Yo también/)).toHaveCount(0);
    expect((await contexto.cookies()).some((c) => c.name === 'dora_volver'), 'mirar no guarda adónde volver').toBe(false);
    await capturar(visita, 'se-arma-sin-ganas');

    const [idea] = ideasParaPersona([]);
    await ideas.getByRole('link', { name: `Armarlas: ${idea.titulo}` }).click();
    await expect(visita).toHaveURL(new RegExp(`/entrar\\?para=nuevas&idea=${idea.id}$`));
    await expect(visita.getByText('Al entrar, seguís directo a armar tus ganas.')).toBeVisible();
    await entrarConCorreo(visita, VEINTIOCHO);

    await expect(visita).toHaveURL(/\/bienvenida$/);
    await visita.getByLabel('Tu nombre').fill(VEINTIOCHO.nombre);
    await visita.getByLabel('Deporte').check();
    await visita.getByLabel(/Tengo 18 años o más/).check();
    await visita.getByRole('button', { name: 'Entrar a DORA' }).click();
    await expect(visita).toHaveURL(new RegExp(`/ganas/nueva\\?idea=${idea.id}$`));
    await expect(visita.getByText(`“${idea.titulo}” se arma dentro de una comunidad.`)).toBeVisible();
    await capturar(visita, 'se-arma-idea-sin-comunidad');
  } finally {
    await contexto.close();
    const { data: cuentas } = await base.auth.admin.listUsers({ perPage: 1000 });
    const cuenta = cuentas.users.find((u) => u.email === VEINTIOCHO.correo);
    if (cuenta) expect((await base.auth.admin.deleteUser(cuenta.id)).error).toBeNull();
  }
});
