/**
 * RECORRIDO AVISOS CON "VER MÁS" (s5-11, primera lista): una persona de prueba creada aquí tiene 35 avisos
 *   (de dos en dos con la misma hora, también justo en el corte). Ve 30, toca "Ver más" y ve los 5 que faltan:
 *   entre las dos páginas, cada aviso una sola vez. Al final ya no hay "Ver más".
 *   No toca a las demás personas de prueba: la cuenta y sus ganas (canceladas y en revisión, como todo primer presencial) nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, CONTRASENA, iniciarSesion, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const VEINTIUNO: Persona = { numero: 21, nombre: 'Prueba Veintiuno', correo: 'prueba21@dora.test' };
const CUANTOS = 35;
const titulo = (n: number) => `Aviso de prueba ${String(n).padStart(2, '0')}`;

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`), fullPage: true });

/** Los títulos de los avisos que se ven en la lista. */
async function titulosVisibles(pagina: Page): Promise<string[]> {
  const textos = await pagina.getByRole('list', { name: 'Avisos' }).getByRole('listitem').allInnerTexts();
  return textos.map((t) => t.match(/Aviso de prueba \d{2}/)?.[0] ?? t);
}

test('Avisos · se ven 30 y "Ver más" trae los 5 que faltan, sin repetir ni saltar', async ({ browser }) => {
  const base = baseLocal();
  const { data, error } = await base.auth.admin.createUser({ email: VEINTIUNO.correo, password: CONTRASENA, email_confirm: true });
  expect(error).toBeNull();
  const perfilId = data.user!.id;
  const perfil = { id: perfilId, nombre: VEINTIUNO.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();

  const ahora = Date.now();
  const enHoras = (h: number) => new Date(ahora + h * 3_600_000).toISOString();
  const { data: ganas, error: errorGanas } = await base.from('eventos').insert(
    Array.from({ length: CUANTOS }, (_, i) => ({
      titulo: titulo(i + 1), modalidad: 'presencial', inicia_en: enHoras(72), cierra_en: enHoras(48), minimo: 5,
      lugar_id: lugar!.id, organizador_id: perfilId, cancelado: true, proposito: 'Ganas de prueba para llenar la lista de avisos.',
    })),
  ).select('id, titulo');
  expect(errorGanas).toBeNull();
  const idDe = new Map(ganas!.map((g) => [g.titulo, g.id]));
  const { error: errorAvisos } = await base.from('avisos').insert(
    Array.from({ length: CUANTOS }, (_, i) => ({
      perfil_id: perfilId, tipo: 'aprobada', evento_id: idDe.get(titulo(i + 1)),
      creado: new Date(ahora - Math.floor((i + 1) / 2) * 60_000).toISOString(),
    })),
  );
  expect(errorAvisos).toBeNull();

  const contexto = await browser.newContext({ storageState: await iniciarSesion(VEINTIUNO) });
  const veintiuno = await contexto.newPage();
  try {
    await veintiuno.goto('/avisos');
    const lista = veintiuno.getByRole('list', { name: 'Avisos' });
    await expect(lista.getByRole('listitem')).toHaveCount(30);
    await expect(lista.getByText(`Ganas aprobadas: ${titulo(1)}`)).toBeVisible();
    const verMas = veintiuno.getByRole('link', { name: 'Ver más' });
    await expect(verMas).toBeVisible();
    expect((await verMas.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const primera = await titulosVisibles(veintiuno);
    await sinDesborde(veintiuno);
    await capturar(veintiuno, 'avisos-primera-pagina');

    await verMas.click();
    await expect(veintiuno).toHaveURL(/\/avisos\?antes=/);
    await expect(lista.getByRole('listitem')).toHaveCount(5);
    await expect(veintiuno.getByRole('link', { name: 'Ver más' })).toHaveCount(0);
    const segunda = await titulosVisibles(veintiuno);
    await sinDesborde(veintiuno);
    await capturar(veintiuno, 'avisos-ver-mas');

    const todos = Array.from({ length: CUANTOS }, (_, i) => titulo(i + 1));
    expect([...primera, ...segunda].sort(), 'cada aviso una sola vez').toEqual(todos);

    await veintiuno.goto('/avisos?antes=cualquier-cosa');
    await expect(lista.getByRole('listitem')).toHaveCount(30);
  } finally {
    await contexto.close();
    await base.from('eventos').delete().eq('organizador_id', perfilId);
    await base.auth.admin.deleteUser(perfilId).catch(() => undefined);
  }
});
