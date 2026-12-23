/**
 * RECORRIDO "EL TEXTO QUE SE REVISÓ" (s58-2, s61-1, s65-1): una admin lee la descripción y lo que hace falta antes de aprobar
 *   un primer presencial. Si los cambian mientras lee, Aprobar no aprueba: se lo dice y le muestra lo nuevo; al tocar otra vez, aprueba.
 *   Después quien organiza cambia el título: ve la nota, nadie pierde su lugar y el enlace deja de decir que se revisó.
 *   La admin ve los dos textos: con "Está bien" la línea vuelve; con "Volver al texto revisado" vuelve el título original.
 *   Si el texto cambió otra vez mientras lo leía, se le dice y ve el nuevo. Quien no es admin no ve la página.
 *   Las cuentas y las ganas nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, crearCuenta, horasDesdeAhora, iniciarSesion, PERSONAS, sesionDe, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const ADMIN: Persona = { numero: 30, nombre: 'Prueba Treinta', correo: 'prueba30@dora.test' };
const ORGANIZA: Persona = { numero: 31, nombre: 'Prueba Treinta y Uno', correo: 'prueba31@dora.test' };
const ORIGINAL = 'Dominó revisado de prueba';
/** Con dos renglones a propósito: el salto de línea tiene que llegar igual a la base. */
const ANTES = 'Partidas de prueba.\nTraé tu dominó.';
const DESCRIPCION = 'Partidas cortas de prueba.\nPara quien apenas empieza.';
const NOTA = 'Si cambiás el texto, una persona de DORA lo vuelve a leer. Tus ganas siguen abiertas.';
const REVISADO = 'Una persona de DORA revisó este encuentro antes de abrirlo.';

const cambiadas = (pagina: Page) => pagina.getByRole('list', { name: 'Ganas con el texto cambiado' });

/** Quien organiza cambia el título desde la página de sus ganas. */
async function cambiarTitulo(pagina: Page, titulo: string) {
  await pagina.getByRole('button', { name: 'Editar', exact: true }).click();
  const formulario = pagina.getByRole('form', { name: 'Editar las ganas' });
  await expect(formulario.getByText(NOTA)).toBeVisible();
  await formulario.getByLabel('Qué', { exact: true }).fill(titulo);
  await sinDesborde(pagina);
  if (titulo.endsWith('uno')) await capturar(pagina, 'texto-revisado-2-nota-al-editar');
  await formulario.getByRole('button', { name: 'Guardar' }).click();
  await expect(pagina.getByRole('heading', { name: titulo })).toBeVisible();
}

test('El texto que se revisó · una admin lo lee antes, y decide si cambia después', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const adminId = await crearCuenta(ADMIN);
  const organizaId = await crearCuenta(ORGANIZA);
  expect((await base.from('admins').insert({ perfil_id: adminId })).error).toBeNull();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: dos } = await base.from('perfiles').select('id').eq('nombre', PERSONAS[1].nombre).single();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: ORIGINAL, descripcion: ANTES, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(96), cierra_en: enHoras(48),
    minimo: 5, organizador_id: organizaId, proposito: 'Jugar dominó con gente nueva de la zona.',
  }).select('id').single();
  expect(error).toBeNull();
  const id = ganas!.id as string;
  expect((await base.from('eventos_hace_falta').insert({ evento_id: id, cosa: 'hielera' })).error).toBeNull();

  const contextos = await Promise.all([
    browser.newContext({ storageState: await iniciarSesion(ADMIN) }),
    browser.newContext({ storageState: await iniciarSesion(ORGANIZA) }),
    browser.newContext({ storageState: sesionDe(PERSONAS[1]) }),
    browser.newContext(),
  ]);
  try {
    const [admin, organiza, otra, visita] = await Promise.all(contextos.map((c) => c.newPage()));
    const diceRevisado = async (cuantas: number) => {
      await visita.goto(`/eventos/${id}`);
      await expect(visita.getByRole('button', { name: 'Yo también' })).toBeVisible();
      await expect(visita.getByText(REVISADO)).toHaveCount(cuantas);
    };

    // 1. Antes de aprobar se lee la descripción. Sin ganas cambiadas, la sección no existe.
    await admin.goto('/admin/revisar');
    const pendiente = admin.getByRole('list', { name: 'Encuentros por revisar' }).getByRole('listitem').filter({ hasText: ORIGINAL });
    await expect(pendiente.getByText(ANTES)).toBeVisible();
    await expect(pendiente.getByRole('definition').filter({ hasText: /^hielera$/ })).toBeVisible();
    await expect(admin.getByRole('heading', { name: 'Cambiaron después de revisar' })).toHaveCount(0);
    await sinDesborde(admin);
    await capturar(admin, 'texto-revisado-1-antes-de-aprobar');
    await organiza.goto(`/eventos/${id}`);
    await organiza.getByRole('button', { name: 'Editar', exact: true }).click();
    const edicion = organiza.getByRole('form', { name: 'Editar las ganas' });
    await edicion.getByLabel(/^De qué se trata/).fill(DESCRIPCION);
    await edicion.getByRole('button', { name: 'Guardar' }).click();
    await expect(edicion).toHaveCount(0);
    expect((await base.from('eventos_hace_falta').update({ cosa: 'hielera, parlante' }).eq('evento_id', id)).error).toBeNull();
    const aprobar = admin.getByRole('button', { name: `Aprobar ${ORIGINAL}` });
    await aprobar.click();
    await expect(pendiente.getByRole('alert')).toHaveText('Cambió el texto o lo que hace falta mientras lo leías. Leelo otra vez.');
    await expect(pendiente.getByText(DESCRIPCION)).toBeVisible();
    await expect(pendiente.getByText('hielera, parlante')).toBeVisible();
    await sinDesborde(admin);
    await capturar(admin, 'texto-revisado-4-cambio-mientras-leia');
    await aprobar.click();
    await expect(pendiente).toHaveCount(0);
    expect((await base.from('inscripciones').insert({ evento_id: id, perfil_id: dos!.id })).error).toBeNull();
    await diceRevisado(1);

    // 2. Quien organiza cambia el título: ve la nota y quien ya iba sigue adentro.
    await organiza.goto(`/eventos/${id}`);
    await cambiarTitulo(organiza, 'Dominó cambiado uno');
    const { count } = await base.from('inscripciones').select('*', { count: 'exact', head: true }).eq('evento_id', id).eq('perfil_id', dos!.id);
    expect(count).toBe(1);
    await diceRevisado(0);

    // 5. Quien no es admin no ve la página.
    await otra.goto('/admin/revisar');
    await expect(otra.getByText('Esta página no está disponible')).toBeVisible();
    await expect(cambiadas(otra)).toHaveCount(0);

    // 3. La admin ve los dos textos. Si cambió otra vez mientras leía, no lo acepta sin leerlo.
    await admin.goto('/admin/revisar');
    const fila = cambiadas(admin).getByRole('listitem').filter({ hasText: ORIGINAL });
    await expect(fila.getByRole('group', { name: 'Lo que se revisó' })).toContainText(ORIGINAL);
    await expect(fila.getByRole('group', { name: 'Como está hoy' })).toContainText('Dominó cambiado uno');
    await sinDesborde(admin);
    await capturar(admin, 'texto-revisado-3-los-dos-textos');
    await cambiarTitulo(organiza, 'Dominó cambiado dos');
    await fila.getByRole('button', { name: /^Está bien/ }).click();
    await expect(fila.getByRole('alert')).toHaveText('Ese texto ya no está esperando o cambió otra vez. Volvé a leerlo.');
    await expect(fila.getByRole('group', { name: 'Como está hoy' })).toContainText('Dominó cambiado dos');
    await fila.getByRole('button', { name: /^Está bien/ }).click();
    await expect(fila).toHaveCount(0);
    await diceRevisado(1);

    // 4. "Volver al texto revisado": las ganas muestran otra vez el último que se aceptó.
    await cambiarTitulo(organiza, 'Dominó cambiado tres');
    await diceRevisado(0);
    await admin.goto('/admin/revisar');
    await admin.getByRole('button', { name: 'Volver al texto revisado: Dominó cambiado dos' }).click();
    await expect(admin.getByRole('heading', { name: 'Cambiaron después de revisar' })).toHaveCount(0);
    await diceRevisado(1);
    await expect(visita.getByRole('heading', { name: 'Dominó cambiado dos' })).toBeVisible();
  } finally {
    await Promise.all(contextos.map((c) => c.close()));
    await base.from('eventos').delete().eq('id', id);
    await base.from('admins').delete().eq('perfil_id', adminId);
    for (const cuenta of [adminId, organizaId]) await base.auth.admin.deleteUser(cuenta).catch(() => undefined);
  }
});
