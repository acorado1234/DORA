/**
 * RECORRIDO "GANAS DEL TALLER" (s69-2): en un taller con colegios se comparte /taller/CODIGO.
 *   Una persona adulta sin cuenta lo abre, ve "Te invitó el taller de …" y la tarjeta de esas ganas antes de pedir cuenta,
 *   toca la tarjeta y "Yo también": DORA le pide entrar, guarda la vuelta para sumarla y recuerda el taller
 *   (cookie "taller:CODIGO") para anotarlo al crear el perfil (lo prueba supabase/pruebas/taller-para-anotar.test.ts).
 *   Un código que no existe nunca deja la página vacía: muestra ganas cerca o "Armá la primera".
 *   Crea su propio taller y sus ganas, y los borra al final.
 */
import { expect, test } from '@playwright/test';
import { capturarPantalla, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS } from './personas';
import { LUGAR_DE_PRUEBA } from './preparar';

const GANAS = 'Café del taller de prueba';
const NOMBRE = 'IA · Colegio de prueba';
const CODIGO = 'PRUEBA26';

test('/taller/CODIGO · sin cuenta ve las ganas del taller y se suma', async ({ browser }) => {
  const base = baseLocal();
  const enHoras = horasDesdeAhora();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const idDe = (n: number) => perfiles!.find((p) => p.nombre === PERSONAS[n].nombre)!.id;
  const { data: lugar } = await base.from('lugares').select('id').eq('nombre', LUGAR_DE_PRUEBA).limit(1).single();

  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: GANAS, modalidad: 'presencial', lugar_id: lugar!.id, inicia_en: enHoras(30), cierra_en: enHoras(2), minimo: 5, organizador_id: idDe(0),
  }).select('id').single();
  expect(error).toBeNull();
  const contexto = await browser.newContext();
  try {
    expect((await base.from('eventos').update({ revision: 'aprobada' }).eq('id', ganas!.id).neq('revision', 'no_requiere')).error).toBeNull();
    for (const n of [0, 1]) expect((await base.from('inscripciones').insert({ evento_id: ganas!.id, perfil_id: idDe(n) })).error).toBeNull();
    expect((await base.from('talleres').insert({ codigo: CODIGO, nombre: NOMBRE, evento_id: ganas!.id, creado_por: idDe(0) })).error).toBeNull();

    const visita = await contexto.newPage();
    await visita.goto(`/taller/${CODIGO.toLowerCase()}`);
    await expect(visita.getByRole('heading', { name: `Te invitó el taller de ${NOMBRE}` })).toBeVisible();
    const tarjeta = visita.getByRole('link', { name: new RegExp(GANAS) });
    await expect(tarjeta).toContainText('Yo también');
    await expect(tarjeta).not.toContainText(LUGAR_DE_PRUEBA);
    const origen = (await contexto.cookies()).find((c) => c.name === 'dora_origen');
    expect(decodeURIComponent(origen?.value ?? '')).toBe(`taller:${CODIGO}`);
    await capturarPantalla(visita, 'ganas-del-taller');
    await sinDesborde(visita);

    await tarjeta.click();
    await expect(visita).toHaveURL(new RegExp(`/eventos/${ganas!.id}$`));
    await visita.getByRole('button', { name: 'Yo también' }).click();
    await expect(visita).toHaveURL(/\/entrar\?para=ganas$/);
    const volver = (await contexto.cookies()).find((c) => c.name === 'dora_volver');
    expect(decodeURIComponent(volver?.value ?? '')).toContain(`/eventos/${ganas!.id}`);
    expect(decodeURIComponent((await contexto.cookies()).find((c) => c.name === 'dora_origen')?.value ?? '')).toBe(`taller:${CODIGO}`);

    const otra = await contexto.newPage();
    await otra.goto('/taller/NOEXISTE');
    await expect(otra.getByRole('heading', { name: 'Este enlace de taller ya no está activo' })).toBeVisible();
    await expect(otra.getByRole('link', { name: /Yo también|Armá la primera/ }).first()).toBeVisible();
    await sinDesborde(otra);
  } finally {
    await contexto.close();
    await base.from('talleres').delete().eq('codigo', CODIGO);
    expect((await base.from('eventos').delete().eq('id', ganas!.id)).error).toBeNull();
  }
});
