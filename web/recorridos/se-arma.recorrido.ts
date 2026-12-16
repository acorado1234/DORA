/**
 * RECORRIDO "/SE-ARMA" (t03): alguien sin cuenta toca el enlace de la bio en el navegador de TikTok.
 *   Ve las ganas que se están armando ("Falta 1", qué, día y zona), sin hora ni lugar exacto; las canceladas no salen.
 *   Toca una y llega a su página, con "Yo también" a la vista, en la misma pestaña.
 *   El estado vacío lo prueba componentes/eventos/por-armarse.test.ts (aquí hay ganas de otros recorridos).
 *   Crea sus propias ganas y las borra al final.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const NAVEGADOR_DE_TIKTOK = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_35.1.0 BytedanceWebview/d8a21c6';
const TITULO = 'Ajedrez del enlace de prueba';
const CANCELADAS = 'Canceladas del enlace de prueba';

const capturar = (pagina: Page, nombre: string) => pagina.screenshot({ path: path.join(CARPETA_CAPTURAS, `${nombre}.png`) });

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

test('/se-arma · sin cuenta ve lo que se está armando y entra a unas ganas', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (n: number) => perfiles!.find((p) => p.nombre === PERSONAS[n].nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const creadas: string[] = [];

  /**
   * Con 5 de 6 y en 26 horas: les falta 1 y son pronto, así salen entre las primeras 10.
   * Pide 6 porque estas personas ya coincidieron en otros recorridos: con 5 se armarían con 3 y quedarían al final.
   */
  async function tirarGanas(titulo: string): Promise<string> {
    const { data, error } = await base.from('eventos').insert({
      titulo, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(26), cierra_en: enHoras(2), minimo: 6, organizador_id: idDe(0),
    }).select('id').single();
    expect(error).toBeNull();
    creadas.push(data!.id);
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', data!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const n of [0, 1, 2, 3, 4]) {
      expect((await base.from('inscripciones').upsert({ evento_id: data!.id, perfil_id: idDe(n) }, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    }
    return data!.id;
  }

  const contexto = await browser.newContext({ userAgent: NAVEGADOR_DE_TIKTOK });
  try {
    const abiertas = await tirarGanas(TITULO);
    const canceladas = await tirarGanas(CANCELADAS);
    expect((await base.from('eventos').update({ cancelado: true }).eq('id', canceladas)).error).toBeNull();

    const visita = await contexto.newPage();
    await visita.goto('/se-arma');
    await expect(visita).toHaveURL(/\/se-arma$/);
    await expect(visita.getByRole('heading', { name: '¿Se arma o no se arma?' })).toBeVisible();
    const fila = visita.getByRole('link', { name: TITULO });
    await expect(fila).toBeVisible();
    await expect(fila).toContainText('Falta 1');
    await expect(fila).not.toContainText(LUGAR_DE_PRUEBA);
    await expect(fila).not.toContainText(/\d{1,2}:\d{2}/);
    await expect(visita.getByText(CANCELADAS)).toHaveCount(0);
    await capturar(visita, 'se-arma');
    await sinDesborde(visita);

    await fila.click();
    await expect(visita).toHaveURL(new RegExp(`/eventos/${abiertas}$`));
    await expect(visita.getByRole('button', { name: 'Yo también' })).toBeInViewport({ ratio: 1 });
    expect(contexto.pages()).toHaveLength(1);
  } finally {
    await contexto.close();
    for (const id of creadas) expect((await base.from('eventos').delete().eq('id', id)).error).toBeNull();
  }
});
