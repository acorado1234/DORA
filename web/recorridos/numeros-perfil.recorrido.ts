/**
 * RECORRIDO NÚMEROS DEL PERFIL (s17-1): Cinco abre su perfil.
 *   Con 2 llegadas verificadas no ve la cifra de encuentros; con 3 ve "Encuentros 3" en grande.
 *   Una llegada sin verificar no suma. Sin rankings ni comparaciones con otras personas.
 *   Encima, el hito celebrado (s72-1): "Ya saliste en persona con DORA" (la base da la cifra desde 3), el escalón y nunca el puesto,
 *   con "Compartir" (s72-2): el mensaje trae el escalón, "Mis salidas" y el enlace a su perfil.
 *   Los encuentros de prueba son pasados y, al final, se cancelan: un cancelado no cuenta, así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas y su lugar de prueba.
 */
import { expect, test } from '@playwright/test';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, PERSONAS, sesionDe } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const haceHoras = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

test('Números del perfil · la cifra aparece desde 3 llegadas verificadas', async ({ browser }) => {
  const [UNO, , , , CINCO] = PERSONAS;
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', [UNO.nombre, CINCO.nombre]);
  const idDe = (nombre: string) => perfiles!.find((f) => f.nombre === nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();
  const creados: string[] = [];

  /** Un encuentro pasado con Cinco apuntada y su llegada (verificada o no). */
  async function encuentroPasado(verificada: boolean) {
    const horas = 200 + creados.length * 170;
    const { data: ganas, error } = await base.from('eventos').insert({
      titulo: 'Encuentro para contar', modalidad: 'presencial', inicia_en: haceHoras(-30), cierra_en: haceHoras(-5), minimo: 5,
      duracion_min: 120, lugar_id: lugar!.id, organizador_id: idDe(UNO.nombre),
    }).select('id').single();
    expect(error).toBeNull();
    creados.push(ganas!.id);
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    const fila = { evento_id: ganas!.id, perfil_id: idDe(CINCO.nombre) };
    expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();
    expect((await base.from('eventos').update({ inicia_en: haceHoras(horas), cierra_en: haceHoras(horas + 25) }).eq('id', ganas!.id)).error).toBeNull();
    expect((await base.from('llegadas').insert({ ...fila, verificada })).error).toBeNull();
  }

  const { data: yaTenia } = await base.from('llegadas').select('evento_id, eventos!inner(cancelado)')
    .eq('perfil_id', idDe(CINCO.nombre)).eq('verificada', true).eq('eventos.cancelado', false);
  const antes = yaTenia?.length ?? 0;

  const contexto = await browser.newContext({ storageState: sesionDe(CINCO) });
  const cinco = await contexto.newPage();
  const numeros = cinco.getByRole('region', { name: 'Lo que has vivido en DORA' });
  try {
    if (antes < 3) {
      // Hasta 2 verificadas (y una sin verificar, que no suma): sin cifra de encuentros.
      for (let i = antes; i < 2; i++) await encuentroPasado(true);
      await encuentroPasado(false);
      await cinco.goto('/perfil');
      await expect(cinco.getByText(CINCO.nombre, { exact: true }).first()).toBeVisible();
      await expect(numeros.getByText('Encuentros', { exact: true })).toHaveCount(0);
      await encuentroPasado(true);
    }
    const esperado = Math.max(antes, 3);
    await cinco.goto('/perfil');
    await expect(numeros.getByText('Encuentros', { exact: true })).toBeVisible();
    await expect(numeros.getByText(String(esperado), { exact: true }).first()).toBeVisible();
    await expect(numeros.getByText(/ranking|puesto|más que/i)).toHaveCount(0);
    const hito = cinco.getByText(/^(Ya saliste en persona con DORA|Ya llegaste a \d+ encuentros)$/);
    await expect(hito).toBeVisible();
    await expect(hito).toHaveText(esperado >= 5 ? /\d+ encuentros/ : 'Ya saliste en persona con DORA');
    // s72-2: su dueña lo comparte; el mensaje lleva el escalón, "Mis salidas" y el enlace a su perfil.
    const compartir = cinco.getByRole('link', { name: 'Compartir', exact: true });
    await expect(compartir).toBeVisible();
    const mensaje = new URL((await compartir.getAttribute('href'))!).searchParams.get('text') ?? '';
    expect(mensaje).toMatch(/^(Ya salí en persona con DORA|Ya llegué a \d+ encuentros con DORA)\. Mirá Mis salidas: https?:\/\/\S+\/personas\/\S+$/);
    expect(mensaje).not.toMatch(/libera tu potencial/i);
    await capturar(cinco, 'hitos');
    await capturar(cinco, 'numeros-perfil-1');
    await sinDesborde(cinco);
  } finally {
    if (creados.length > 0) await base.from('eventos').update({ cancelado: true }).in('id', creados);
    await contexto.close();
  }
});
