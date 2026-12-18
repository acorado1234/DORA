/**
 * RECORRIDO "TE AVISAMOS, EL ENVÍO" (s24-4). Corre después de dora.recorrido.ts (usa sus perfiles).
 *   1) Cinco, admin, abre /admin/claves-aviso, genera y ve las dos claves; Dos, que no es admin, no ve nada.
 *   2) Unas ganas se arman con Uno (con teléfono guardado) y Dos (sin teléfono): queda un solo intento, el de Uno,
 *      y "Yo también" responde aunque ese teléfono no exista. Llamar otra vez a /avisos/enviar no lo repite.
 * Las claves de prueba del servidor nacen en cada corrida (scripts/claves-de-aviso-de-prueba.mjs).
 * De 22:00 a 6:59 de Guatemala DORA no manda nada: si corre a esa hora, lo correcto es cero intentos.
 */
import { createECDH, randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { huellaDeEnvio } from '../src/dominio/claves-aviso';
import { esDeNoche } from '../src/dominio/te-avisamos';
import { capturar, sinDesborde } from './capturas';
import { baseLocal, horasDesdeAhora, PERSONAS, sesionDe } from './personas';

const [UNO, DOS, , , CINCO] = PERSONAS;
const TITULO = 'Charla de prueba para el envío';

async function idDe(nombre: string): Promise<string> {
  const { data } = await baseLocal().from('perfiles').select('id').eq('nombre', nombre).single();
  return data!.id;
}

/** Deja en la base la huella de la clave del servidor, como cuando Adrián ya puso las dos en Vercel. */
async function ponerHuellaDelServidor() {
  const huella = await huellaDeEnvio(process.env.VAPID_PRIVATE_KEY!);
  expect((await baseLocal().from('llave_de_envio').upsert({ id: 1, huella })).error).toBeNull();
}

test('Claves de aviso · la admin las genera y las ve una vez; quien no es admin no ve nada', async ({ browser }) => {
  const contextoDos = await browser.newContext({ storageState: sesionDe(DOS) });
  const dos = await contextoDos.newPage();
  await dos.goto('/admin/claves-aviso');
  await expect(dos.getByText('Esta página no está disponible')).toBeVisible();
  await expect(dos.getByRole('button', { name: /Generar/ })).toHaveCount(0);
  await contextoDos.close();

  const base = baseLocal();
  const admin = await idDe(CINCO.nombre);
  expect((await base.from('admins').insert({ perfil_id: admin })).error).toBeNull();
  const contexto = await browser.newContext({ storageState: sesionDe(CINCO) });
  try {
    const pagina = await contexto.newPage();
    await pagina.goto('/admin/claves-aviso');
    await pagina.getByRole('button', { name: 'Generar de nuevo' }).click();
    await capturar(pagina, 'claves-aviso-confirmar');
    await sinDesborde(pagina);
    await pagina.getByRole('button', { name: 'Sí, cambiar las claves' }).click();

    const publica = pagina.getByRole('region', { name: 'Clave pública' });
    const privada = pagina.getByRole('region', { name: 'Clave privada' });
    await expect(publica).toContainText('NEXT_PUBLIC_VAPID_PUBLIC_KEY');
    await expect(privada).toContainText('VAPID_PRIVATE_KEY');
    await sinDesborde(pagina);
    await capturar(pagina, 'claves-aviso-listas');

    // La base guardó solo la huella de la clave que se mostró.
    const clave = (await privada.locator('[data-clave]').innerText()).trim();
    const { data: llave } = await base.from('llave_de_envio').select('huella').single();
    expect(llave!.huella).toBe(await huellaDeEnvio(clave));

    await pagina.reload();
    await expect(pagina.getByRole('button', { name: 'Generar de nuevo' })).toBeVisible();
    await expect(pagina.locator('[data-clave]')).toHaveCount(0);
  } finally {
    await contexto.close();
    await base.from('admins').delete().eq('perfil_id', admin);
  }
});

test('Se arma · un solo intento, al teléfono de quien lo pidió, y "Yo también" no espera', async ({ browser, request }) => {
  await ponerHuellaDelServidor();
  const base = baseLocal();
  const [uno, dos] = await Promise.all([idDe(UNO.nombre), idDe(DOS.nombre)]);
  const horas = horasDesdeAhora();
  const { data: ganas, error } = await base.from('eventos').insert({
    titulo: TITULO, modalidad: 'virtual', inicia_en: horas(96), cierra_en: horas(72), minimo: 5, organizador_id: uno,
  }).select('id').single();
  expect(error).toBeNull();
  // Virtual: se arma con 2. Uno ya va; falta el toque de Dos.
  const fila = { evento_id: ganas!.id, perfil_id: uno };
  expect((await base.from('inscripciones').upsert(fila, { onConflict: 'evento_id,perfil_id', ignoreDuplicates: true })).error).toBeNull();

  const telefono = createECDH('prime256v1');
  telefono.generateKeys();
  const endpoint = 'https://no-existe-dora.push.apple.com/telefono-de-prueba';
  expect((await base.from('suscripciones_aviso').insert({
    perfil_id: uno, endpoint, p256dh: telefono.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url'),
  })).error).toBeNull();

  const contexto = await browser.newContext({ storageState: sesionDe(DOS) });
  try {
    const pagina = await contexto.newPage();
    await pagina.goto(`/eventos/${ganas!.id}`);
    const deNoche = esDeNoche(new Date());
    await pagina.getByRole('button', { name: 'Yo también' }).click();
    await expect(pagina.getByRole('button', { name: 'Yo también' })).toHaveCount(0);

    // El botón cambia antes de que responda el servidor: se espera a que la base diga "Se armó".
    const avisos = async () => {
      const { data } = await base.from('avisos').select('id, perfil_id').eq('evento_id', ganas!.id).eq('tipo', 'se_armo');
      return data!;
    };
    await expect.poll(async () => (await avisos()).map((a) => a.perfil_id).sort()).toEqual([uno, dos].sort());
    const ids = (await avisos()).map((a) => a.id);
    const intentos = async () => {
      const { data } = await base.from('envios_aviso').select('perfil_id, estado').in('aviso_id', ids);
      return data!;
    };
    if (!deNoche) {
      await expect.poll(async () => (await intentos()).map((i) => [i.perfil_id, i.estado === 'tomado'])).toEqual([[uno, false]]);
    }
    const antes = await intentos();
    expect((await request.post('/avisos/enviar')).status()).toBe(204);
    await pagina.waitForTimeout(1_500);
    expect(await intentos()).toEqual(antes);
    expect(antes).toHaveLength(deNoche ? 0 : 1);
  } finally {
    await contexto.close();
    await base.from('suscripciones_aviso').delete().eq('endpoint', endpoint);
    await base.from('eventos').delete().eq('id', ganas!.id);
  }
});
