/**
 * RECORRIDO "HORAS DE DORA EN TENGO GANAS DE…" (s7-2): con "Sábado 10:00" activa en su zona, una persona abre
 *   "Tengo ganas de…" en su comunidad, ve el botón con la próxima fecha, lo toca y el día y la hora quedan llenos;
 *   con "Otra hora" aparece el selector de siempre y también sirve. Sin horas en la zona, el paso queda como antes.
 *   No publica nada. Crea su cuenta, su comunidad y la hora, y borra todo al final.
 */
import { expect, test } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { botonesDeHorasDora } from '../src/dominio/horas-dora';
import { baseLocal, CONTRASENA, iniciarSesion, PERSONAS, type Persona } from './personas';

const PERSONA: Persona = { numero: 36, nombre: 'Prueba Treinta y Seis', correo: 'prueba36@dora.test' };
const ZONA = 'Santa Catarina Pinula';
const SABADO_10 = { diaSemana: 6, hora: '10:00' };

test('Tengo ganas de… · la hora de DORA de la zona se elige con un toque; sin horas, como siempre', async ({ browser }) => {
  const base = baseLocal();
  const { data: cuenta, error: errorCuenta } = await base.auth.admin.createUser({ email: PERSONA.correo, password: CONTRASENA, email_confirm: true });
  expect(errorCuenta).toBeNull();
  const id = cuenta.user!.id;
  const perfil = { id, nombre: PERSONA.nombre, rol: 'Profesional', intereses: ['musica'], confirmo_mayoria_en: new Date().toISOString() };
  expect((await base.from('perfiles').insert(perfil)).error).toBeNull();
  expect((await base.from('zonas_de_perfil').insert({ perfil_id: id, zona: ZONA })).error).toBeNull();
  const { data: otros } = await base.from('perfiles').select('id').in('nombre', [PERSONAS[1].nombre, PERSONAS[2].nombre]);
  const slug = `horas-dora-${Date.now().toString(36)}`;
  const { data: comunidad, error } = await base.from('comunidades')
    .insert({ slug, nombre: 'Horas de prueba', tipo: 'abierta', area: 'lenguaje', departamento: 'Guatemala', color: '#F28FB0', creada_por: id }).select('id').single();
  expect(error).toBeNull();
  for (const p of [{ id }, ...otros!]) {
    const miembro = { comunidad_id: comunidad!.id, perfil_id: p.id };
    expect((await base.from('miembros').upsert(miembro, { onConflict: 'comunidad_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
  }
  expect((await base.from('horas_dora').insert({ zona: ZONA, dia_semana: SABADO_10.diaSemana, hora: SABADO_10.hora })).error).toBeNull();

  const contexto = await browser.newContext({ storageState: await iniciarSesion(PERSONA), viewport: { width: 390, height: 844 } });
  try {
    const pagina = await contexto.newPage();
    await pagina.goto(`/comunidades/${slug}/eventos/nuevo`);
    const [esperado] = botonesDeHorasDora([SABADO_10], new Date());
    const boton = pagina.getByRole('button', { name: esperado.texto });
    await expect(boton).toBeVisible();
    await expect(pagina.getByText('Aquí se junta más gente.')).toBeVisible();
    await expect(pagina.getByLabel('Día', { exact: true })).toBeHidden();

    await boton.click();
    await expect(boton).toHaveAttribute('aria-pressed', 'true');
    await capturarPantalla(pagina, 'horas-dora-ganas');
    await sinDesborde(pagina);

    await pagina.getByRole('button', { name: 'Otra hora' }).click();
    const dia = pagina.getByLabel('Día', { exact: true });
    await expect(dia).toHaveValue(esperado.fecha);
    await expect(pagina.getByLabel('Hora', { exact: true })).toHaveValue(esperado.hora);
    await pagina.getByLabel('Hora', { exact: true }).fill('17:00');
    await expect(boton).toHaveAttribute('aria-pressed', 'false');
    await expect(pagina.getByRole('button', { name: 'Otra hora' })).toHaveCount(0);

    // Sin horas en la zona: el paso de fecha se ve como antes, sin botones vacíos.
    expect((await base.from('horas_dora').delete().eq('zona', ZONA)).error).toBeNull();
    await pagina.reload();
    await expect(pagina.getByLabel('Día', { exact: true })).toBeVisible();
    await expect(pagina.getByRole('button', { name: 'Otra hora' })).toHaveCount(0);
    await expect(pagina.getByText('Aquí se junta más gente.')).toHaveCount(0);
  } finally {
    await contexto.close();
    await base.from('horas_dora').delete().eq('zona', ZONA);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
    expect((await base.auth.admin.deleteUser(id)).error).toBeNull();
  }
});
