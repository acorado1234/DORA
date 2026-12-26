/**
 * RECORRIDO "HORAS DE DORA EN CERCA" (s7-3): una persona de Zona 1 con una hora de DORA en su zona abre Cerca.
 *   Dos ganas de su comunidad en Zona 1 (presenciales, ya aprobadas): una creada antes y más pronto, otra que cae en la hora de DORA.
 *   La de la hora de DORA sale arriba y la otra sigue a la vista. Sin horas en la zona, el orden es el de siempre.
 *   Ya tiene unas ganas suyas (virtual), así Cerca no le muestra el bloque de recién llegada.
 *   No publica nada desde la pantalla. Crea su cuenta, su comunidad, las ganas y la hora, y borra todo al final.
 */
import { expect, test, type Page } from '@playwright/test';
import { DESFASE_GUATEMALA_MS } from '../src/dominio/calendario';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, CONTRASENA, horasDesdeAhora, iniciarSesion, PERSONAS, type Persona } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const PERSONA: Persona = { numero: 37, nombre: 'Prueba Treinta y Siete', correo: 'prueba37@dora.test' };
const ZONA = 'Zona 1';
const ANTES = 'Caminata de prueba (antes)';
const EN_HORA = 'Caminata de prueba (hora de DORA)';
const HORA_MS = 3_600_000;

/** La hora de DORA (día y "HH:MM" de Guatemala) de un instante. */
function horaDoraDe(fecha: Date): { dia_semana: number; hora: string } {
  const local = new Date(fecha.getTime() + DESFASE_GUATEMALA_MS);
  return { dia_semana: local.getUTCDay(), hora: `${String(local.getUTCHours()).padStart(2, '0')}:00` };
}

/** En qué orden salen las dos ganas en la lista de Cerca. */
async function ordenEnCerca(pagina: Page): Promise<string[]> {
  await pagina.goto('/inicio');
  const cerca = pagina.getByRole('region', { name: 'Cerca' });
  await expect(cerca.getByText(ANTES)).toBeVisible();
  await expect(cerca.getByText(EN_HORA)).toBeVisible();
  const texto = await cerca.innerText();
  return [ANTES, EN_HORA].sort((a, b) => texto.indexOf(a) - texto.indexOf(b));
}

test('Cerca · entre las de tu zona, primero las que caen en una hora de DORA; sin horas, como siempre', async ({ browser }) => {
  const base = baseLocal();
  const horas = horasDesdeAhora();
  const { data: cuenta, error: errorCuenta } = await base.auth.admin.createUser({ email: PERSONA.correo, password: CONTRASENA, email_confirm: true });
  expect(errorCuenta).toBeNull();
  const id = cuenta.user!.id;
  const perfil = { id, nombre: PERSONA.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  expect((await base.from('zonas_de_perfil').insert({ perfil_id: id, zona: ZONA })).error).toBeNull();
  const { data: otros } = await base.from('perfiles').select('id').in('nombre', [PERSONAS[1].nombre, PERSONAS[2].nombre]);
  const organiza = otros![0].id as string;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug: `horas-cerca-${Date.now().toString(36)}`, nombre: 'Horas en Cerca de prueba', tipo: 'abierta', area: 'deporte', departamento: 'Guatemala', creada_por: id })
    .select('id').single();
  expect(error).toBeNull();
  for (const p of [{ id }, ...otros!]) {
    const miembro = { comunidad_id: comunidad!.id, perfil_id: p.id };
    expect((await base.from('miembros').upsert(miembro, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).single();
  const enHora = new Date(Math.ceil((Date.now() + 96 * HORA_MS) / HORA_MS) * HORA_MS);
  const presencial = (titulo: string, inicia: string) => ({
    titulo, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: inicia, cierra_en: horas(30), minimo: 5,
    organizador_id: organiza, comunidad_id: comunidad!.id,
  });
  const { data: ganas, error: errorGanas } = await base.from('eventos').insert([
    presencial(ANTES, horas(60)),
    { titulo: 'Mis ganas de prueba', modalidad: 'virtual', inicia_en: horas(70), cierra_en: horas(30), minimo: 2, organizador_id: id, comunidad_id: comunidad!.id },
  ]).select('id');
  expect(errorGanas).toBeNull();
  const { data: segunda, error: errorSegunda } = await base.from('eventos').insert(presencial(EN_HORA, enHora.toISOString())).select('id').single();
  expect(errorSegunda).toBeNull();
  const idsDeGanas = [...ganas!.map((g) => g.id as string), segunda!.id as string];
  // Como si una persona del equipo ya hubiera revisado los presenciales (regla de fuego 3).
  expect((await base.from('eventos').update({ revision: 'aprobada' }).in('id', idsDeGanas).eq('modalidad', 'presencial')).error).toBeNull();

  const contexto = await browser.newContext({ storageState: await iniciarSesion(PERSONA), viewport: { width: 390, height: 844 } });
  let horaId = '';
  try {
    const pagina = await contexto.newPage();
    expect(await ordenEnCerca(pagina), 'sin horas de DORA, la más pronto primero').toEqual([ANTES, EN_HORA]);

    const { data: hora, error: errorHora } = await base.from('horas_dora').insert({ zona: ZONA, ...horaDoraDe(enHora) }).select('id').single();
    expect(errorHora).toBeNull();
    horaId = hora!.id;
    expect(await ordenEnCerca(pagina), 'con la hora de DORA, la que cae en ella sale arriba').toEqual([EN_HORA, ANTES]);
    await capturarPantalla(pagina, 'horas-dora-cerca');
    await sinDesborde(pagina);
  } finally {
    await contexto.close();
    if (horaId) await base.from('horas_dora').delete().eq('id', horaId);
    await base.from('eventos').delete().in('id', idsDeGanas);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    expect((await base.auth.admin.deleteUser(id)).error).toBeNull();
  }
});
