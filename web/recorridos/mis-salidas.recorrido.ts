/**
 * RECORRIDO MIS SALIDAS (s26-2a y 2b): Uno abre su perfil y sube 3 fotos de 2 días distintos.
 *   Ve "Encontramos 2 salidas" con el título ya puesto, cambia uno, confirma y aparecen en su perfil.
 *   Las fotos originales traen fecha y ubicación GPS en el EXIF; lo que queda en Storage no trae EXIF.
 *   Quien tenga un "Ya llegué" verificado (de dora.recorrido.ts) tiene 13 salidas: la de ese encuentro lleva "✓ Verificada" y
 *   las demás no; se ven 12 y "Ver más" trae la 13.ª.
 *   Esa misma persona sube una foto tomada el día de ese encuentro: la salida queda ligada a él sola y lleva "✓ Verificada" (2c).
 *   Al final se borran las salidas y archivos de prueba (base local), así queda todo como estaba.
 *   Corre después de dora.recorrido.ts (orden alfabético): usa a sus personas.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { baseLocal, CARPETA_CAPTURAS, PERSONAS, sesionDe } from './personas';

async function sinDesborde(pagina: Page) {
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho, 'la pantalla se desborda de lado').toBeLessThanOrEqual(390);
}

/** Un JPEG de verdad, dibujado en el navegador, de un color por foto. */
async function jpegDePrueba(pagina: Page, color: string): Promise<Buffer> {
  const datos = await pagina.evaluate((relleno) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = 1200;
    lienzo.height = 900;
    const pincel = lienzo.getContext('2d')!;
    pincel.fillStyle = relleno;
    pincel.fillRect(0, 0, 1200, 900);
    pincel.fillStyle = '#f4efe6';
    pincel.fillRect(300, 200, 600, 500);
    return lienzo.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, color);
  return Buffer.from(datos, 'base64');
}

/**
 * Le pone al JPEG un EXIF como el de un teléfono: DateTimeOriginal (hora de Guatemala) y un bloque GPS.
 * TIFF big-endian: IFD0 con punteros a Exif (0x8769) y GPS (0x8825); Exif con 0x9003; GPS con su versión.
 */
function conExif(jpeg: Buffer, fecha: string): Buffer {
  const tiff = Buffer.alloc(94);
  tiff.write('MM', 0, 'ascii'); tiff.writeUInt16BE(42, 2); tiff.writeUInt32BE(8, 4);
  tiff.writeUInt16BE(2, 8);
  tiff.writeUInt16BE(0x8769, 10); tiff.writeUInt16BE(4, 12); tiff.writeUInt32BE(1, 14); tiff.writeUInt32BE(38, 18);
  tiff.writeUInt16BE(0x8825, 22); tiff.writeUInt16BE(4, 24); tiff.writeUInt32BE(1, 26); tiff.writeUInt32BE(76, 30);
  tiff.writeUInt32BE(0, 34);
  tiff.writeUInt16BE(1, 38);
  tiff.writeUInt16BE(0x9003, 40); tiff.writeUInt16BE(2, 42); tiff.writeUInt32BE(20, 44); tiff.writeUInt32BE(56, 48);
  tiff.writeUInt32BE(0, 52);
  tiff.write(`${fecha}\0`, 56, 'ascii');
  tiff.writeUInt16BE(1, 76);
  tiff.writeUInt16BE(0x0000, 78); tiff.writeUInt16BE(1, 80); tiff.writeUInt32BE(4, 82); tiff.writeUInt32BE(0x02020000, 86);
  tiff.writeUInt32BE(0, 90);
  const cuerpo = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), tiff]);
  const cabeza = Buffer.from([0xff, 0xe1, (cuerpo.length + 2) >> 8, (cuerpo.length + 2) & 0xff]);
  return Buffer.concat([jpeg.subarray(0, 2), cabeza, cuerpo, jpeg.subarray(2)]);
}

const tieneExif = (bytes: Buffer) => bytes.includes(Buffer.from('Exif\0\0', 'binary'));

test('Mis salidas · subir fotos de 2 días arma 2 salidas y lo guardado va sin EXIF', async ({ browser }) => {
  const [UNO] = PERSONAS;
  const base = baseLocal();
  const { data: perfil } = await base.from('perfiles').select('id').eq('nombre', UNO.nombre).single();
  const contexto = await browser.newContext({ storageState: sesionDe(UNO) });
  const uno = await contexto.newPage();
  try {
    await uno.goto('/perfil');
    const seccion = uno.getByRole('region', { name: 'Mis salidas' });
    await expect(seccion.getByText('Nunca subás fotos donde se vea la cara de alguien menor de edad.')).toBeVisible();

    const [rojo, azul, lila] = await Promise.all(['#7a2e2e', '#2e3a7a', '#5b2e7a'].map((c) => jpegDePrueba(uno, c)));
    const fotos = [
      { name: 'volcan-1.jpg', mimeType: 'image/jpeg', buffer: conExif(rojo, '2026:11:21 09:15:00') },
      { name: 'volcan-2.jpg', mimeType: 'image/jpeg', buffer: conExif(azul, '2026:11:21 11:40:00') },
      { name: 'cafe.jpg', mimeType: 'image/jpeg', buffer: conExif(lila, '2026:11:28 18:30:00') },
    ];
    expect(fotos.every((f) => tieneExif(f.buffer))).toBe(true);
    await seccion.getByLabel('Subí lo que ya hiciste').setInputFiles(fotos);

    await expect(seccion.getByText('Encontramos 2 salidas')).toBeVisible();
    await expect(seccion.getByLabel('28 nov 2026 · 1 foto')).toHaveValue('Salida del 28 nov 2026');
    await seccion.getByLabel('21 nov 2026 · 2 fotos').fill('Volcán con el grupo');
    await uno.screenshot({ path: path.join(CARPETA_CAPTURAS, 'mis-salidas-1-confirmar.png'), fullPage: true });
    await sinDesborde(uno);

    await seccion.getByRole('button', { name: 'Subir las 2 salidas' }).click();
    await expect(seccion.getByText('¡Listo! Ya están en tu perfil.')).toBeVisible({ timeout: 30_000 });
    await expect(seccion.getByText('Volcán con el grupo')).toBeVisible();
    await expect(seccion.getByText('21 nov 2026 · 2 fotos')).toBeVisible();
    await expect(seccion.getByText('Salida del 28 nov 2026')).toBeVisible();
    const portada = seccion.getByRole('img', { name: 'Foto de Volcán con el grupo' });
    await expect.poll(() => portada.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await uno.screenshot({ path: path.join(CARPETA_CAPTURAS, 'mis-salidas-2-en-perfil.png'), fullPage: true });
    await sinDesborde(uno);

    // Lo guardado: 3 fotos, ninguna con EXIF (ni fecha ni GPS).
    const { data: guardadas } = await base.from('salida_fotos').select('ruta, salidas!inner(titulo)').eq('perfil_id', perfil!.id)
      .in('salidas.titulo', ['Volcán con el grupo', 'Salida del 28 nov 2026']);
    expect(guardadas).toHaveLength(3);
    for (const { ruta } of guardadas!) {
      const { data: archivo, error } = await base.storage.from('salidas').download(ruta);
      expect(error).toBeNull();
      expect(tieneExif(Buffer.from(await archivo!.arrayBuffer())), `la foto ${ruta} todavía trae EXIF`).toBe(false);
    }
  } finally {
    const { data: deUno } = await base.from('salida_fotos').select('ruta').eq('perfil_id', perfil!.id);
    if (deUno?.length) await base.storage.from('salidas').remove(deUno.map((f) => f.ruta));
    await base.from('salidas').delete().eq('perfil_id', perfil!.id);
    await contexto.close();
  }
});

test('Mis salidas · la del encuentro con llegada verificada lleva ✓ y "Ver más" trae las que faltan', async ({ browser }) => {
  const base = baseLocal();
  // Quién de las personas de prueba tiene un "Ya llegué" verificado (lo deja dora.recorrido.ts) en unas ganas sin cancelar.
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const { data: llegadas } = await base.from('llegadas').select('evento_id, perfil_id, eventos!inner(cancelado)')
    .eq('verificada', true).eq('eventos.cancelado', false).in('perfil_id', (perfiles ?? []).map((p) => p.id)).limit(1);
  expect(llegadas?.length, 'alguna persona de prueba debería tener una llegada verificada').toBe(1);
  const perfil = perfiles!.find((p) => p.id === llegadas![0].perfil_id)!;
  const DOS = PERSONAS.find((p) => p.nombre === perfil.nombre)!;
  const ganas = { id: llegadas![0].evento_id };
  // 12 salidas de antes (sin DORA), del 1 al 12 de octubre, y la del encuentro, la más reciente.
  const deAntes = Array.from({ length: 12 }, (_, i) => ({
    perfil_id: perfil.id, titulo: `Caminata ${i + 1}`, fecha: `2026-10-${String(i + 1).padStart(2, '0')}`,
  }));
  const conDora = { perfil_id: perfil.id, titulo: 'Ajedrez en el café', fecha: '2026-11-30', evento_id: ganas.id };
  expect((await base.from('salidas').insert([...deAntes, conDora])).error).toBeNull();
  const contexto = await browser.newContext({ storageState: sesionDe(DOS) });
  const dos = await contexto.newPage();
  try {
    await dos.goto('/perfil');
    const seccion = dos.getByRole('region', { name: 'Mis salidas' });
    const filas = seccion.getByRole('listitem');
    await expect(filas).toHaveCount(12);
    await expect(filas.filter({ hasText: 'Ajedrez en el café' })).toContainText('✓ Verificada');
    await expect(seccion.getByText('✓ Verificada')).toHaveCount(1);
    await expect(seccion.getByText('Caminata 1', { exact: true })).toHaveCount(0);
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'mis-salidas-3-verificada.png'), fullPage: true });
    await sinDesborde(dos);

    await seccion.getByRole('link', { name: 'Ver más' }).click();
    await expect(dos).toHaveURL(/\/perfil\?salidas=24/);
    await expect(filas).toHaveCount(13);
    await expect(seccion.getByText('Caminata 1', { exact: true })).toBeVisible();
    await expect(seccion.getByRole('link', { name: 'Ver más' })).toHaveCount(0);
    await sinDesborde(dos);
  } finally {
    await base.from('salidas').delete().eq('perfil_id', perfil.id);
    await contexto.close();
  }
});

test('Mis salidas · una foto del día del encuentro queda ligada a él y lleva ✓', async ({ browser }) => {
  const base = baseLocal();
  const { data: perfiles } = await base.from('perfiles').select('id, nombre').in('nombre', PERSONAS.map((p) => p.nombre));
  const { data: llegadas } = await base.from('llegadas').select('evento_id, perfil_id, eventos!inner(inicia_en, cancelado)')
    .eq('verificada', true).eq('eventos.cancelado', false).in('perfil_id', (perfiles ?? []).map((p) => p.id)).limit(1);
  expect(llegadas?.length, 'alguna persona de prueba debería tener una llegada verificada').toBe(1);
  const perfil = perfiles!.find((p) => p.id === llegadas![0].perfil_id)!;
  const DOS = PERSONAS.find((p) => p.nombre === perfil.nombre)!;
  const { inicia_en } = (Array.isArray(llegadas![0].eventos) ? llegadas![0].eventos[0] : llegadas![0].eventos) as { inicia_en: string };
  // La hora del encuentro como la anota el teléfono: hora de Guatemala (UTC-6), "AAAA:MM:DD HH:MM:SS".
  const enGuatemala = new Date(new Date(inicia_en).getTime() - 6 * 3_600_000).toISOString();
  const fechaExif = `${enGuatemala.slice(0, 10).replaceAll('-', ':')} ${enGuatemala.slice(11, 19)}`;
  const contexto = await browser.newContext({ storageState: sesionDe(DOS) });
  const dos = await contexto.newPage();
  try {
    await dos.goto('/perfil');
    const seccion = dos.getByRole('region', { name: 'Mis salidas' });
    const foto = conExif(await jpegDePrueba(dos, '#2e5a7a'), fechaExif);
    await seccion.getByLabel('Subí lo que ya hiciste').setInputFiles([{ name: 'encuentro.jpg', mimeType: 'image/jpeg', buffer: foto }]);
    await expect(seccion.getByText('Encontramos 1 salida')).toBeVisible();
    await seccion.getByRole('textbox').first().fill('La de DORA');
    await seccion.getByRole('button', { name: /^Subir/ }).click();
    await expect(seccion.getByText('¡Listo! Ya están en tu perfil.')).toBeVisible({ timeout: 30_000 });
    await expect(seccion.getByRole('listitem').filter({ hasText: 'La de DORA' })).toContainText('✓ Verificada');
    await dos.screenshot({ path: path.join(CARPETA_CAPTURAS, 'mis-salidas-4-ligada.png'), fullPage: true });
    await sinDesborde(dos);

    const { data: guardada } = await base.from('salidas').select('evento_id').eq('perfil_id', perfil.id).eq('titulo', 'La de DORA').single();
    expect(guardada?.evento_id, 'la salida debería quedar ligada al encuentro de ese día').not.toBeNull();
  } finally {
    const { data: fotos } = await base.from('salida_fotos').select('ruta').eq('perfil_id', perfil.id);
    if (fotos?.length) await base.storage.from('salidas').remove(fotos.map((f) => f.ruta));
    await base.from('salidas').delete().eq('perfil_id', perfil.id);
    await contexto.close();
  }
});
