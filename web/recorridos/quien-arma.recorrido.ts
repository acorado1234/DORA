/**
 * RECORRIDO "QUIÉN ARMA ESTO" (s57-2): alguien sin cuenta abre el enlace y ve en qué se apoya el encuentro antes del "Yo también".
 *   Presencial de alguien sin historia: lugar público y revisión, sin números. De alguien que ya juntó gente: además, cuánta.
 *   Si quien organiza cambia el texto después de aprobado (s58-1), la línea de la revisión ya no sale; la del lugar, sí.
 *   Virtual sin historia: no hay bloque. Nunca el nombre de quien organiza, el del lugar ni la hora.
 *   Crea sus propias ganas y las borra al final; las cuentas de prueba vuelven a su fecha.
 */
import { expect, test, type Page } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const TITULO = 'Ajedrez con confianza de prueba';
const LUGAR_PUBLICO = 'Es en un lugar público del catálogo de DORA.';
const REVISADO = 'Una persona de DORA revisó este encuentro antes de abrirlo.';
const CON_HISTORIA = 'Quien lo arma ya juntó gente 1 vez: llegaron 3 personas.';

const bloque = (pagina: Page) => pagina.getByRole('list', { name: 'En qué se apoya este encuentro' });

/** Lo que vale en los tres casos: nada que diga quién, dónde exactamente ni a qué hora, y "Yo también" entero a la vista. */
async function sinDatosDeMas(pagina: Page) {
  await expect(pagina.getByRole('heading', { name: TITULO })).toBeVisible();
  const texto = await pagina.locator('main').innerText();
  for (const { nombre } of PERSONAS) expect(texto).not.toContain(nombre);
  expect(texto).not.toContain(LUGAR_DE_PRUEBA);
  expect(texto).not.toMatch(/\d{1,2}:\d{2}/);
  expect(texto).not.toMatch(/segur[oa]|garantizad/i);
  await expect(pagina.getByRole('button', { name: 'Yo también' })).toBeInViewport({ ratio: 1 });
  await sinDesborde(pagina);
}

test('Quién arma esto · en qué se apoya el encuentro, sin decir quién lo arma', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre, creado').in('nombre', PERSONAS.map((p) => p.nombre));
  const perfilDe = (n: number) => perfiles!.find((p) => p.nombre === PERSONAS[n].nombre)!;
  const [sinHistoria, conHistoria] = [perfilDe(3).id, perfilDe(4).id];
  const llegaron = [0, 1, 2].map(perfilDe);
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const creadas: string[] = [];

  async function tirarGanas(organizador: string, extra: Record<string, unknown> = {}): Promise<string> {
    const { data, error } = await base.from('eventos').insert({
      titulo: TITULO, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(96), cierra_en: enHoras(48), minimo: 5, organizador_id: organizador,
      proposito: 'Jugar ajedrez con gente nueva de la zona.', ...extra,
    }).select('id').single();
    expect(error).toBeNull();
    creadas.push(data!.id);
    return data!.id;
  }

  async function tirarPresencialRevisada(organizador: string): Promise<string> {
    const id = await tirarGanas(organizador);
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', id)).error).toBeNull();
    return id;
  }

  /** Un encuentro de ayer al que llegaron tres personas, con cuentas de hace un mes para que cuenten. */
  async function juntarGenteAyer(organizador: string) {
    const id = await tirarPresencialRevisada(organizador);
    expect((await base.from('perfiles').update({ creado: enHoras(-24 * 30) }).in('id', llegaron.map((p) => p.id))).error).toBeNull();
    const filas = llegaron.map((p) => ({ evento_id: id, perfil_id: p.id }));
    expect((await base.from('inscripciones').insert(filas)).error).toBeNull();
    expect((await base.from('eventos').update({ inicia_en: enHoras(-24), cierra_en: enHoras(-48) }).eq('id', id)).error).toBeNull();
    expect((await base.from('llegadas').insert(filas.map((fila) => ({ ...fila, verificada: true })))).error).toBeNull();
  }

  const contexto = await browser.newContext();
  try {
    const visita = await contexto.newPage();

    const revisada = await tirarPresencialRevisada(sinHistoria);
    await visita.goto(`/eventos/${revisada}`);
    await expect(bloque(visita).getByRole('listitem')).toHaveText([LUGAR_PUBLICO, REVISADO]);
    await sinDatosDeMas(visita);
    await capturarPantalla(visita, 'quien-arma-1-sin-historia');

    expect((await base.from('eventos').update({ descripcion: 'Otra descripción de prueba, que nadie revisó.' }).eq('id', revisada)).error).toBeNull();
    await visita.reload();
    await expect(bloque(visita).getByRole('listitem')).toHaveText([LUGAR_PUBLICO]);
    await sinDatosDeMas(visita);

    await juntarGenteAyer(conHistoria);
    await visita.goto(`/eventos/${await tirarPresencialRevisada(conHistoria)}`);
    await expect(bloque(visita).getByRole('listitem')).toHaveText([LUGAR_PUBLICO, REVISADO, CON_HISTORIA]);
    await sinDatosDeMas(visita);
    await capturarPantalla(visita, 'quien-arma-2-con-historia');

    await visita.goto(`/eventos/${await tirarGanas(sinHistoria, { modalidad: 'virtual', lugar_id: null })}`);
    await sinDatosDeMas(visita);
    await expect(bloque(visita)).toHaveCount(0);
  } finally {
    await contexto.close();
    for (const id of creadas) expect((await base.from('eventos').delete().eq('id', id)).error).toBeNull();
    for (const p of llegaron) expect((await base.from('perfiles').update({ creado: p.creado }).eq('id', p.id)).error).toBeNull();
  }
});
