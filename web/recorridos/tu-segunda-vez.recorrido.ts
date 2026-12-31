/**
 * RECORRIDO "TU SEGUNDA VEZ" (s78-2): una comunidad de prueba con un encuentro de Uno de hace 5 días, con llegadas
 *   verificadas de Uno, Tres y dos cuentas nuevas que nacen aquí: Treinta y nueve (es su única llegada) y Cuarenta
 *   (que además llegó a otro de hace 8 días). Uno arma unas ganas presenciales en el catálogo, aprobadas, y Uno y Tres
 *   se apuntan. Treinta y nueve abre Mi semana y ve "Tu segunda vez" con las ganas y "2 ya estuvieron contigo",
 *   sin ningún nombre de persona (captura tu-segunda-vez.png a 390 px sin desbordes). "Yo también" la apunta y la
 *   tarjeta se va. Sin esa inscripción vuelve; la X ("Ahora no") la quita y al recargar no vuelve. Cuarenta, con
 *   2 llegadas, no la ve.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, horasDesdeAhora, iniciarSesion, PERSONAS, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const [UNO, , TRES] = PERSONAS;
const PRIMERA: Persona = { numero: 39, nombre: 'Prueba Treinta y nueve', correo: 'prueba39@dora.test' };
const SEGUNDA: Persona = { numero: 40, nombre: 'Prueba Cuarenta', correo: 'prueba40@dora.test' };
const NOMBRE = 'Fotografía de prueba para la segunda vez';
const TITULO = 'Caminata de fotos de prueba';
const DIA_MS = 24 * 3_600_000;

async function abrirSemana(browser: Browser, p: Persona): Promise<Page> {
  const pagina = await (await browser.newContext({ storageState: await iniciarSesion(p) })).newPage();
  await pagina.goto('/semana');
  await expect(pagina.getByRole('heading', { name: 'Mi semana' })).toBeVisible();
  return pagina;
}

test('Tu segunda vez: quien fue una vez ve ganas donde van conocidos, se apunta o la cierra; con 2 llegadas no sale', async ({ browser }) => {
  test.setTimeout(150_000);
  const base = baseLocal();
  const cuentas: string[] = [];
  for (const p of [PRIMERA, SEGUNDA]) {
    const { data: cuenta, error } = await base.auth.admin.createUser({ email: p.correo, password: CONTRASENA, email_confirm: true });
    expect(error).toBeNull();
    cuentas.push(cuenta.user!.id);
    const perfil = { id: cuenta.user!.id, nombre: p.nombre, rol: 'Profesional', intereses: ['arte'], confirmo_mayoria_en: new Date().toISOString() };
    expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  }
  const TODAS = [UNO, TRES, PRIMERA, SEGUNDA];
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', TODAS.map((p) => p.nombre));
  const idDe = (p: Persona) => perfiles!.find((f) => f.nombre === p.nombre)!.id;
  const horas = horasDesdeAhora();

  const { data: comunidad, error } = await base.from('comunidades').insert({
    slug: `segunda-vez-prueba-${Date.now()}`, nombre: NOMBRE, tipo: 'abierta', area: 'arte', creada_por: idDe(UNO),
  }).select('id').single();
  expect(error).toBeNull();
  const eventos: string[] = [];
  try {
    for (const p of TODAS) {
      const fila = { comunidad_id: comunidad!.id, perfil_id: idDe(p) };
      expect((await base.from('miembros').upsert(fila, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    const apuntar = async (eventoId: string, personas: Persona[]) => {
      for (const p of personas) {
        const fila = { evento_id: eventoId, perfil_id: idDe(p) };
        expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
      }
    };

    // Dos encuentros virtuales de Uno, armados a futuro y corridos al pasado: hace 5 días (el primero) y hace 8.
    for (const dias of [5, 8]) {
      const { data: ganas, error: alCrear } = await base.from('eventos').insert({
        titulo: `${TITULO} (hace ${dias} días)`, modalidad: 'virtual', inicia_en: horas(96), cierra_en: horas(72), minimo: 2,
        duracion_min: 60, organizador_id: idDe(UNO), comunidad_id: comunidad!.id,
      }).select('id').single();
      expect(alCrear).toBeNull();
      eventos.push(ganas!.id);
      await apuntar(ganas!.id, TODAS);
      const iniciaEn = new Date(Date.now() - dias * DIA_MS).toISOString();
      expect((await base.from('eventos').update({ inicia_en: iniciaEn, cierra_en: iniciaEn }).eq('id', ganas!.id)).error).toBeNull();
    }
    const [primero, otro] = eventos;
    for (const p of TODAS) {
      expect((await base.from('llegadas').insert({ evento_id: primero, perfil_id: idDe(p), verificada: true })).error).toBeNull();
    }
    expect((await base.from('llegadas').insert({ evento_id: otro, perfil_id: idDe(SEGUNDA), verificada: true })).error).toBeNull();

    // Las ganas que vienen: presenciales en el catálogo, aprobadas, con Uno y Tres apuntados.
    const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
    const { data: vienen, error: alArmar } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: horas(72), cierra_en: horas(24), minimo: 5,
      duracion_min: 90, organizador_id: idDe(UNO), comunidad_id: comunidad!.id,
    }).select('id').single();
    expect(alArmar).toBeNull();
    eventos.push(vienen!.id);
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', vienen!.id).neq('revision', 'no_requiere')).error).toBeNull();
    await apuntar(vienen!.id, [UNO, TRES]);

    const pagina = await abrirSemana(browser, PRIMERA);
    const tarjeta = pagina.locator('[data-prueba="tu-segunda-vez"]');
    await expect(tarjeta.getByRole('heading', { name: 'Tu segunda vez' })).toBeVisible();
    const fila = tarjeta.locator('div', { hasText: TITULO }).filter({ has: pagina.getByRole('button', { name: 'Yo también' }) }).last();
    await expect(fila).toContainText('2 ya estuvieron contigo');
    for (const p of TODAS) await expect(tarjeta).not.toContainText(p.nombre);
    await tarjeta.scrollIntoViewIfNeeded();
    await capturar(pagina, 'tu-segunda-vez');
    await sinDesborde(pagina);

    // "Yo también": queda apuntada y la tarjeta se va.
    await fila.getByRole('button', { name: 'Yo también' }).click();
    await expect(tarjeta).toHaveCount(0);
    const { count } = await base.from('inscripciones').select('perfil_id', { count: 'exact', head: true })
      .eq('evento_id', vienen!.id).eq('perfil_id', idDe(PRIMERA));
    expect(count).toBe(1);

    // Sin esa inscripción vuelve; la X la quita y al recargar no vuelve.
    expect((await base.from('inscripciones').delete().eq('evento_id', vienen!.id).eq('perfil_id', idDe(PRIMERA))).error).toBeNull();
    await pagina.reload();
    await tarjeta.getByRole('button', { name: 'Ahora no' }).click();
    await expect(tarjeta).toHaveCount(0);
    await pagina.reload();
    await expect(pagina.getByRole('heading', { name: 'Mi semana' })).toBeVisible();
    await expect(tarjeta).toHaveCount(0);

    // Cuarenta: con 2 llegadas ya no es su primera vez.
    const cuarenta = await abrirSemana(browser, SEGUNDA);
    await expect(cuarenta.locator('[data-prueba="tu-segunda-vez"]')).toHaveCount(0);

    for (const p of [pagina, cuarenta]) await p.context().close();
  } finally {
    await base.from('tarjetas_cerradas').delete().eq('tipo', 'segunda_vez').in('clave', eventos);
    if (eventos.length) await base.from('eventos').delete().in('id', eventos);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    for (const id of cuentas) await base.auth.admin.deleteUser(id).catch(() => undefined);
  }
});
