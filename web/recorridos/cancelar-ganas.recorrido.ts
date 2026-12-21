/**
 * RECORRIDO "YA NO SE PUEDE HACER" (s60-2): cancelar unas ganas, con un camino para cada quien.
 *   Organiza cancela con 2 personas apuntadas: la hoja dice a cuántas se les avisa y pide un motivo. Una de ellas ve el aviso
 *   en la campana, abre las ganas y lee "Se canceló: …" con otras parecidas; Mi semana y Cerca ya no las muestran.
 *   Quien organizaba sigue a "Probemos otro día" con el formulario lleno. Quien no organiza no ve el botón.
 *   Una admin cancela unas ganas aprobadas desde su página, y otras desde /admin/revisar.
 *   Sin cuenta, el enlace no cuenta nada del encuentro. Las cuentas, la comunidad y las ganas nacen y se borran aquí.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, crearCuenta, horasDesdeAhora, iniciarSesion, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const persona = (numero: number, apodo: string): Persona => ({ numero, nombre: `Prueba ${apodo}`, correo: `prueba${numero}@dora.test` });
const ORGANIZA = persona(40, 'Cuarenta');
const VA = persona(41, 'Cuarenta y Uno');
const TAMBIEN_VA = persona(42, 'Cuarenta y Dos');
const NO_VA = persona(43, 'Cuarenta y Tres');
const ADMIN = persona(44, 'Cuarenta y Cuatro');

const TITULO = 'Lotería cancelada de prueba';
const PARECIDA = 'Lotería parecida de prueba';
const DE_ADMIN = 'Lotería que cancela la admin de prueba';
const CON_TEXTO_NUEVO = 'Lotería con el texto cambiado de prueba';

const botonDeQuienOrganiza = (pagina: Page) => pagina.getByRole('button', { name: 'Ya no se puede hacer' });
const botonDeAdmin = (pagina: Page) => pagina.getByRole('button', { name: 'Cancelar estas ganas' });
const seCancelo = (pagina: Page) => pagina.getByRole('region', { name: 'Se canceló' });

test('Cancelar unas ganas · quien iba se entera y todos tienen a dónde seguir', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const ids: string[] = [];
  for (const p of [ORGANIZA, VA, TAMBIEN_VA, NO_VA, ADMIN]) ids.push(await crearCuenta(p));
  const [organiza, va, tambienVa, , admin] = ids;
  expect((await base.from('admins').insert({ perfil_id: admin })).error).toBeNull();
  const slug = `cancelar-prueba-${Date.now()}`;
  const { data: comunidad, error: errorComunidad } = await base.from('comunidades')
    .insert({ slug, nombre: 'Lotería de prueba', tipo: 'abierta', area: 'musica', departamento: 'Guatemala' }).select('id').single();
  expect(errorComunidad).toBeNull();
  const miembros = [organiza, va, tambienVa].map((perfil_id) => ({ comunidad_id: comunidad!.id, perfil_id }));
  expect((await base.from('miembros').insert(miembros)).error).toBeNull();
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();

  /** Unas ganas en persona ya aprobadas, con estas personas apuntadas. */
  const crearGanas = async (titulo: string, organizador_id: string, apuntadas: string[]) => {
    const { data, error } = await base.from('eventos').insert({
      titulo, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(96), cierra_en: enHoras(48), minimo: 5,
      organizador_id, comunidad_id: comunidad!.id, proposito: 'Jugar lotería con gente nueva de la zona.',
    }).select('id').single();
    expect(error).toBeNull();
    const id = data!.id as string;
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', id)).error).toBeNull();
    if (apuntadas.length > 0) {
      const filas = apuntadas.map((perfil_id) => ({ evento_id: id, perfil_id }));
      expect((await base.from('inscripciones').upsert(filas, { onConflict: 'evento_id,perfil_id' })).error).toBeNull();
    }
    return id;
  };

  const contextos = await Promise.all([
    ...await Promise.all([ORGANIZA, VA, NO_VA, ADMIN].map(async (p) => browser.newContext({ storageState: await iniciarSesion(p) }))),
    browser.newContext(),
  ]);
  try {
    const id = await crearGanas(TITULO, organiza, [organiza, va, tambienVa]);
    const parecida = await crearGanas(PARECIDA, admin, [admin]);
    const enlace = `/eventos/${id}`;
    const [deOrganiza, deVa, deNoVa, deAdmin, visita] = await Promise.all(contextos.map((c) => c.newPage()));

    // Quien va y quien no: no ven el botón, y las ganas están vivas en Mi semana y en Cerca.
    await deVa.goto(enlace);
    await expect(deVa.getByRole('heading', { name: TITULO })).toBeVisible();
    await expect(botonDeQuienOrganiza(deVa)).toHaveCount(0);
    await expect(botonDeAdmin(deVa)).toHaveCount(0);
    await deNoVa.goto(enlace);
    await expect(deNoVa.getByRole('heading', { name: TITULO })).toBeVisible();
    await expect(botonDeQuienOrganiza(deNoVa)).toHaveCount(0);
    await deVa.goto('/semana');
    await expect(deVa.getByText(TITULO).first()).toBeVisible();
    await deNoVa.goto('/inicio');
    await expect(deNoVa.getByText(TITULO).first()).toBeVisible();

    // Quien organiza abre la hoja: a cuántas se les avisa, y "Mejor no" no cambia nada.
    await deOrganiza.goto(enlace);
    await botonDeQuienOrganiza(deOrganiza).click();
    const hoja = deOrganiza.getByRole('form', { name: 'Ya no se puede hacer' });
    await expect(hoja.getByText('Les avisamos a las 2 personas que iban.')).toBeVisible();
    await hoja.getByRole('button', { name: 'Mejor no' }).click();
    await expect(hoja).toHaveCount(0);
    await botonDeQuienOrganiza(deOrganiza).click();
    await hoja.getByRole('radio', { name: 'No puedo ese día' }).check();
    await sinDesborde(deOrganiza);
    await capturar(deOrganiza, 'cancelar-ganas-1-la-hoja');
    await hoja.getByRole('button', { name: 'Sí, cancelar' }).click();
    await expect(seCancelo(deOrganiza)).toContainText('Se canceló: quien organiza no puede ese día.');
    await expect(botonDeQuienOrganiza(deOrganiza)).toHaveCount(0);

    // Quien iba: el aviso en la campana lleva a "Se canceló" con unas parecidas. Ya no hay nada que lo invite a ir.
    await deVa.goto('/avisos');
    await deVa.getByRole('link', { name: `Se canceló: ${TITULO}` }).click();
    await expect(deVa).toHaveURL(new RegExp(`${enlace}$`));
    await expect(seCancelo(deVa)).toContainText('Se canceló: quien organiza no puede ese día.');
    await expect(seCancelo(deVa)).toContainText(PARECIDA);
    await expect(seCancelo(deVa).getByRole('link', { name: 'Ver y sumarme' })).toHaveAttribute('href', `/eventos/${parecida}`);
    await expect(seCancelo(deVa).getByRole('link', { name: 'Armar las tuyas' })).toBeVisible();
    for (const nombre of ['Ya no voy', 'Compartir']) await expect(deVa.getByRole('button', { name: nombre })).toHaveCount(0);
    await sinDesborde(deVa);
    await capturar(deVa, 'cancelar-ganas-2-quien-iba');
    await deVa.goto('/semana');
    await expect(deVa.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(deVa.getByText(TITULO)).toHaveCount(0);
    await deNoVa.goto('/inicio');
    await expect(deNoVa.getByText(PARECIDA).first()).toBeVisible();
    await expect(deNoVa.getByText(TITULO)).toHaveCount(0);

    // Sin cuenta, y con cuenta sin haber ido: nada del encuentro.
    for (const pagina of [visita, deNoVa]) {
      await pagina.goto(enlace);
      await expect(pagina.getByRole('heading', { name: 'Estas ganas ya no están abiertas' })).toBeVisible();
      await expect(pagina.getByText(TITULO)).toHaveCount(0);
    }

    // "Probemos otro día" abre el formulario lleno.
    await seCancelo(deOrganiza).getByRole('link', { name: 'Probemos otro día' }).click();
    await expect(deOrganiza).toHaveURL(new RegExp(`repetir=${id}$`));
    await expect(deOrganiza.getByLabel('Nombre')).toHaveValue(TITULO);

    // Una admin cancela unas ganas aprobadas de otra persona, sin elegir motivo. Quien organizaba no ve "Probemos otro día".
    const deOtra = await crearGanas(DE_ADMIN, organiza, [organiza, va]);
    await deAdmin.goto(`/eventos/${deOtra}`);
    await expect(botonDeQuienOrganiza(deAdmin)).toHaveCount(0);
    await botonDeAdmin(deAdmin).click();
    await sinDesborde(deAdmin);
    await capturar(deAdmin, 'cancelar-ganas-3-admin');
    await deAdmin.getByRole('button', { name: 'Sí, cancelar' }).click();
    await expect(seCancelo(deAdmin)).toContainText('Se canceló: el equipo de DORA lo decidió al revisarlo.');
    await deOrganiza.goto(`/eventos/${deOtra}`);
    await expect(seCancelo(deOrganiza)).toContainText('el equipo de DORA lo decidió');
    await expect(seCancelo(deOrganiza).getByRole('link', { name: 'Probemos otro día' })).toHaveCount(0);

    // Y desde /admin/revisar, cuando el texto cambió después de aprobado.
    const cambiadas = await crearGanas('Lotería aprobada de prueba', organiza, [organiza]);
    await deOrganiza.goto(`/eventos/${cambiadas}`);
    await deOrganiza.getByRole('button', { name: 'Editar', exact: true }).click();
    const edicion = deOrganiza.getByRole('form', { name: 'Editar las ganas' });
    await edicion.getByLabel('Qué', { exact: true }).fill(CON_TEXTO_NUEVO);
    await edicion.getByRole('button', { name: 'Guardar' }).click();
    await expect(deOrganiza.getByRole('heading', { name: CON_TEXTO_NUEVO })).toBeVisible();
    await deAdmin.goto('/admin/revisar');
    const fila = deAdmin.getByRole('list', { name: 'Ganas con el texto cambiado' }).getByRole('listitem').filter({ hasText: CON_TEXTO_NUEVO });
    await botonDeAdmin(deAdmin).click();
    await sinDesborde(deAdmin);
    await fila.getByRole('button', { name: 'Sí, cancelar' }).click();
    await expect(fila).toHaveCount(0);
    const { data: canceladas } = await base.from('cancelaciones').select('motivo, por_admin').eq('evento_id', cambiadas).single();
    expect(canceladas).toEqual({ motivo: 'revision', por_admin: true });
  } finally {
    await Promise.all(contextos.map((c) => c.close()));
    await base.from('eventos').delete().eq('comunidad_id', comunidad!.id);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    await base.from('admins').delete().eq('perfil_id', admin);
    for (const cuenta of ids) await base.auth.admin.deleteUser(cuenta).catch(() => undefined);
  }
});
