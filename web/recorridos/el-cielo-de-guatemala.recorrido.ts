/**
 * RECORRIDO "/CIELO" (s18-2b): alguien sin cuenta abre el cielo de Guatemala a 390 px.
 *   Se siembra una comunidad abierta en Petén con dos encuentros de hace 3 horas: Uno organiza el primero (llegan Dos a Cinco)
 *   y Dos el segundo (llega Uno). Así Petén suma 5 personas con llegada verificada, sin contar a quien organiza.
 *   Ve "Petén" y "5 personas", ningún nombre de persona ni de comunidad, y "Ver qué se arma cerca" lleva a /se-arma.
 *   Desde /se-arma, "El cielo de Guatemala" vuelve aquí. El estado sin estrellas lo prueba componentes/cielo/cielo-de-guatemala.test.ts.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas. Al final borra lo que sembró.
 */
import { expect, test } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const COMUNIDAD = 'Caminatas de prueba en Petén';

test('/cielo · sin cuenta ve Guatemala por departamento, sin personas ni comunidades', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (n: number) => perfiles!.find((p) => p.nombre === PERSONAS[n].nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const { data: comunidad, error } = await base.from('comunidades').insert({
    slug: `cielo-gt-prueba-${Date.now().toString(36)}`, nombre: COMUNIDAD, tipo: 'abierta', area: 'deporte', departamento: 'Petén',
  }).select('id').single();
  expect(error).toBeNull();
  const miembros = [0, 1, 2, 3, 4].map((n) => ({ comunidad_id: comunidad!.id, perfil_id: idDe(n) }));
  expect((await base.from('miembros').upsert(miembros, { onConflict: 'comunidad_id,perfil_id' })).error).toBeNull();
  const creados: string[] = [];

  /** Un encuentro de la comunidad que empezó hace 3 horas, con llegadas verificadas de quienes se dan. */
  async function encuentroDeHoy(organiza: number, llegan: number[]) {
    const { data, error: alCrear } = await base.from('eventos').insert({
      titulo: 'Caminata de prueba', modalidad: 'presencial', comunidad_id: comunidad!.id, lugar_id: lugar!.id,
      inicia_en: enHoras(30), cierra_en: enHoras(5), minimo: 5, organizador_id: idDe(organiza),
      proposito: 'Caminar juntos y conocer gente de la zona.',
    }).select('id').single();
    expect(alCrear).toBeNull();
    creados.push(data!.id);
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', data!.id).neq('revision', 'no_requiere')).error).toBeNull();
    const filas = llegan.map((n) => ({ evento_id: data!.id, perfil_id: idDe(n) }));
    expect((await base.from('inscripciones').upsert(filas, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    expect((await base.from('eventos').update({ inicia_en: enHoras(-3), cierra_en: enHoras(-28) }).eq('id', data!.id)).error).toBeNull();
    expect((await base.from('llegadas').insert(filas.map((f) => ({ ...f, verificada: true })))).error).toBeNull();
  }

  const contexto = await browser.newContext();
  try {
    await encuentroDeHoy(0, [1, 2, 3, 4]);
    await encuentroDeHoy(1, [0]);

    const visita = await contexto.newPage();
    await visita.goto('/cielo');
    await expect(visita).toHaveTitle('DORA · El cielo de Guatemala');
    await expect(visita.getByRole('heading', { name: 'El cielo de Guatemala' })).toBeVisible();
    const cielo = visita.getByRole('region', { name: /Esta semana se movieron|Las primeras estrellas/ });
    await expect(cielo.getByText(/^Esta semana se movieron \d[\d,.]* personas en Guatemala$/)).toBeVisible();
    await expect(cielo.getByRole('img', { name: /Guatemala como estrellas/ })).toBeVisible();
    const peten = cielo.getByRole('listitem').filter({ hasText: 'Petén' });
    await expect(peten).toContainText(/\d+ personas/);
    await expect(visita.getByText(COMUNIDAD)).toHaveCount(0);
    for (const p of PERSONAS) await expect(visita.getByText(p.nombre)).toHaveCount(0);
    await capturarPantalla(visita, 'cielo-de-guatemala');
    await sinDesborde(visita);

    await cielo.getByRole('link', { name: 'Ver qué se arma cerca' }).click();
    await expect(visita).toHaveURL(/\/se-arma$/);
    await visita.getByRole('link', { name: 'El cielo de Guatemala' }).click();
    await expect(visita).toHaveURL(/\/cielo$/);
  } finally {
    await contexto.close();
    if (creados.length) await base.from('eventos').delete().in('id', creados);
    await base.from('comunidades').delete().eq('id', comunidad!.id);
  }
});
