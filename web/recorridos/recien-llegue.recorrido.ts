/**
 * RECORRIDO "/RECIEN-LLEGUE" (s68-1): alguien que recién llegó a la capital abre el enlace, sin cuenta.
 *   Ve "Recién llegué. ¿Un café de una hora?" y como mucho 3 ganas presenciales reales, sin hora ni lugar exacto.
 *   Las virtuales no salen (lo prueba dominio/recien-llegue.test.ts). Toca "Yo también" en una, llega a esas ganas y, al sumarse, DORA le pide entrar
 *   y guarda la vuelta para sumarlo. El estado vacío ("Armá la primera") lo prueba componentes/eventos/por-armarse.test.ts
 *   (aquí hay ganas de otros recorridos). Crea sus propias ganas y las borra al final.
 */
import { expect, test } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const CAFE = 'Café de bienvenida de prueba';

test('/recien-llegue · sin cuenta ve pocas ganas presenciales cerca y se suma', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (n: number) => perfiles!.find((p) => p.nombre === PERSONAS[n].nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id, zona').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const creadas: string[] = [];

  /** Con 5 de 6 y en 26 horas, como en /se-arma: les falta 1 y son pronto, así salen entre las primeras. */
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

  const contexto = await browser.newContext();
  try {
    const cafe = await tirarGanas(CAFE);

    const visita = await contexto.newPage();
    await visita.goto(`/recien-llegue?zona=${encodeURIComponent(lugar!.zona ?? '')}`);
    await expect(visita.getByRole('heading', { name: 'Recién llegué. ¿Un café de una hora?' })).toBeVisible();
    const tarjeta = visita.getByRole('link', { name: new RegExp(CAFE) });
    await expect(tarjeta).toBeVisible();
    await expect(tarjeta).toContainText('Falta 1');
    await expect(tarjeta).toContainText('Yo también');
    await expect(tarjeta).not.toContainText(LUGAR_DE_PRUEBA);
    await expect(tarjeta).not.toContainText(/\d{1,2}:\d{2}/);
    expect(await visita.getByRole('link', { name: /Yo también/ }).count()).toBeLessThanOrEqual(3);
    await capturarPantalla(visita, 'recien-llegue');
    await sinDesborde(visita);

    await tarjeta.click();
    await expect(visita).toHaveURL(new RegExp(`/eventos/${cafe}$`));
    await visita.getByRole('button', { name: 'Yo también' }).click();
    await expect(visita).toHaveURL(/\/entrar\?para=ganas$/);
    await expect(visita.getByText('Al entrar, se vuelve directo a esas ganas.')).toBeVisible();
    const volver = (await contexto.cookies()).find((c) => c.name === 'dora_volver');
    expect(decodeURIComponent(volver?.value ?? '')).toContain(`/eventos/${cafe}`);
    expect(decodeURIComponent(volver?.value ?? '')).toContain('sumarme=1');
  } finally {
    await contexto.close();
    for (const id of creadas) expect((await base.from('eventos').delete().eq('id', id)).error).toBeNull();
  }
});
