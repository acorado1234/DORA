/**
 * RECORRIDO "¿QUÉ DÍA LES QUEDA?" (s63-2): proponer y votar.
 *   Quien arma unas ganas sin tocar el enlace no ve nada de votación. Quien propone pone 3 horarios desde
 *   "¿No sabés el día? Preguntá" y vuelve a la comunidad con la tarjeta (queda votando los suyos). Dos personas votan:
 *   los números cambian, cada quien ve lo suyo marcado y desmarcar resta. Quien no es miembro no ve la tarjeta.
 *   Cada botón dice día, hora, cuántas personas y si está marcado. Las cuentas y la comunidad nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, crearCuenta, iniciarSesion, type Persona } from './personas';

const persona = (numero: number, apodo: string): Persona => ({ numero, nombre: `Prueba ${apodo}`, correo: `prueba${numero}@dora.test` });
const PROPONE = persona(50, 'Cincuenta');
const VOTA = persona(51, 'Cincuenta y Uno');
const TAMBIEN_VOTA = persona(52, 'Cincuenta y Dos');
const DE_AFUERA = persona(53, 'Cincuenta y Tres');

const TITULO = 'Ajedrez de prueba';
const PREGUNTA = `¿Qué día les queda para ${TITULO}?`;
const DIA_GT = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Guatemala' });
const enDias = (dias: number) => DIA_GT.format(new Date(Date.now() + dias * 86_400_000));

const tarjeta = (pagina: Page) => pagina.getByRole('article', { name: PREGUNTA });
/** Los horarios, en orden: el primero es el de 5 días. */
const horario = (pagina: Page, i: number) => tarjeta(pagina).getByRole('listitem').nth(i).getByRole('button');
/** Abre la comunidad; en la primera visita de cada miembro sale la celebración de "nació" y se cierra con "Entrar". */
async function abrirComunidad(pagina: Page, enlace: string) {
  await pagina.goto(enlace);
  await pagina.getByRole('dialog').getByRole('button', { name: 'Entrar' }).click({ timeout: 5_000 }).catch(() => {});
}

test('¿Qué día les queda? · proponer 3 horarios y votar sin apuntarse', async ({ browser }) => {
  const base = baseLocal();
  const ids: string[] = [];
  for (const p of [PROPONE, VOTA, TAMBIEN_VOTA, DE_AFUERA]) ids.push(await crearCuenta(p));
  const slug = `que-dia-prueba-${Date.now()}`;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug, nombre: 'Ajedrez de prueba', tipo: 'abierta', area: 'juegos', departamento: 'Guatemala' }).select('id').single();
  expect(error).toBeNull();
  const miembros = ids.slice(0, 3).map((perfil_id) => ({ comunidad_id: comunidad!.id, perfil_id }));
  expect((await base.from('miembros').insert(miembros)).error).toBeNull();

  const contextos = await Promise.all([PROPONE, VOTA, TAMBIEN_VOTA, DE_AFUERA].map(async (p) => browser.newContext({ storageState: await iniciarSesion(p) })));
  try {
    const [dePropone, deVota, deTambien, deAfuera] = await Promise.all(contextos.map((c) => c.newPage()));
    const enLaComunidad = `/comunidades/${slug}`;

    // El camino normal queda igual: el formulario de siempre, con el enlace discreto y nada de votación.
    await dePropone.goto(`${enLaComunidad}/eventos/nuevo`);
    await expect(dePropone.getByLabel('Día', { exact: true })).toBeVisible();
    await expect(dePropone.getByText(/¿Qué día les queda/)).toHaveCount(0);
    await dePropone.getByRole('link', { name: '¿No sabés el día? Preguntá' }).click();

    await expect(dePropone).toHaveURL(new RegExp(`${enLaComunidad}/que-dia$`));
    await dePropone.getByLabel('¿Qué quieren hacer?').fill(TITULO);
    for (const [i, dias] of [5, 6, 7].entries()) {
      await dePropone.getByLabel(`Día del horario ${i + 1}`).fill(enDias(dias));
      await dePropone.getByLabel(`Hora del horario ${i + 1}`).fill('16:00');
    }
    await sinDesborde(dePropone);
    await capturar(dePropone, 'que-dia-proponer');
    await dePropone.getByRole('button', { name: 'Preguntar' }).click();

    // Vuelve a la comunidad con la tarjeta: quien propone queda votando los 3.
    await expect(dePropone).toHaveURL(new RegExp(`${slug}(#que-dia)?$`));
    await abrirComunidad(dePropone, enLaComunidad);
    await expect(tarjeta(dePropone)).toBeVisible();
    await expect(tarjeta(dePropone).getByRole('button', { pressed: true })).toHaveCount(3);
    await expect(tarjeta(dePropone).getByText('Votar no te apunta: cuando haya día, te avisamos.')).toBeVisible();
    await expect(horario(dePropone, 0)).toHaveAccessibleName(/^\S+ \d+ \S+ a las 16:00, 1 persona, marcado por vos$/);

    // Dos personas votan el primero: los números suben y cada quien ve lo suyo marcado.
    await abrirComunidad(deVota, enLaComunidad);
    await expect(horario(deVota, 0)).toHaveAttribute('aria-pressed', 'false');
    await horario(deVota, 0).click();
    await expect(horario(deVota, 0)).toHaveAttribute('aria-pressed', 'true');
    await expect(horario(deVota, 0)).toContainText('Van 2');

    await abrirComunidad(deTambien, enLaComunidad);
    await horario(deTambien, 0).click();
    await expect(horario(deTambien, 0)).toContainText('Van 3');
    await expect(horario(deTambien, 0)).toHaveAccessibleName(/3 personas, marcado por vos$/);
    await sinDesborde(deTambien);
    await capturar(deTambien, 'que-dia-votar');

    // Desmarcar resta, y queda así al volver.
    await horario(deTambien, 0).click();
    await expect(horario(deTambien, 0)).toContainText('Van 2');
    await deTambien.reload();
    await expect(horario(deTambien, 0)).toHaveAttribute('aria-pressed', 'false');
    await expect(horario(deTambien, 0)).toContainText('Van 2');
    await expect(horario(deTambien, 1)).toContainText('Va 1');

    // Quien no es miembro no ve la tarjeta ni puede proponer.
    await deAfuera.goto(enLaComunidad);
    await expect(deAfuera.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(deAfuera.getByText(PREGUNTA)).toHaveCount(0);
    await deAfuera.goto(`${enLaComunidad}/que-dia`);
    await expect(deAfuera.getByText('Primero unite a la comunidad y después preguntás el día.')).toBeVisible();
  } finally {
    await Promise.all(contextos.map((c) => c.close()));
    await base.from('votaciones_dia').delete().eq('comunidad_id', comunidad!.id);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    for (const cuenta of ids) await base.auth.admin.deleteUser(cuenta).catch(() => undefined);
  }
});
