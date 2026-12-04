import { describe, expect, it } from 'vitest';
import {
  agruparFotosEnSalidas, cuantasSalidasMostrar, encuentroDeLaSalida, diaDeSalida, diaEnGuatemala, fechaDeTextoExif, leerFechaDeFoto, rutaDeFotoDeSalida, siguienteTandaDeSalidas, textoDeAvance,
  textoDelDia, textoSalidasEncontradas, tituloDeSalida, tituloSugerido, rutaDePersona, vistaDePersona } from './salidas';

/** Un JPEG mínimo con EXIF: IFD0 (DateTime opcional + puntero al bloque Exif) y el bloque Exif (DateTimeOriginal opcional). */
function jpegConExif({ original, fecha, orden = 'II' }: { original?: string; fecha?: string; orden?: 'II' | 'MM' }): Uint8Array {
  const tiff = new Uint8Array(200);
  const vista = new DataView(tiff.buffer);
  const little = orden === 'II';
  const u16 = (i: number, v: number) => vista.setUint16(i, v, little);
  const u32 = (i: number, v: number) => vista.setUint32(i, v, little);
  const ascii = (i: number, t: string) => [...t].forEach((c, n) => (tiff[i + n] = c.charCodeAt(0)));
  ascii(0, orden); u16(2, 42); u32(4, 8);
  const entradasIfd0 = fecha ? 2 : 1;
  u16(8, entradasIfd0);
  const exif = 8 + 2 + entradasIfd0 * 12 + 4;
  u16(10, 0x8769); u16(12, 4); u32(14, 1); u32(18, exif);
  if (fecha) { u16(22, 0x0132); u16(24, 2); u32(26, 20); u32(30, 120); ascii(120, fecha); }
  u16(exif, original ? 1 : 0);
  if (original) { u16(exif + 2, 0x9003); u16(exif + 4, 2); u32(exif + 6, 20); u32(exif + 10, 150); ascii(150, original); }
  const app1 = [0xff, 0xe1, 0, 8 + tiff.length, ...[...'Exif'].map((c) => c.charCodeAt(0)), 0, 0];
  return new Uint8Array([0xff, 0xd8, ...app1, ...tiff, 0xff, 0xd9]);
}

describe('Salidas: agrupar fotos por día', () => {
  const foto = (iso: string | null, nombre: string) => ({ fecha: iso ? new Date(iso) : null, nombre });

  it('7 fotos de 3 días distintos → 3 salidas, la más reciente primero y en orden de hora', () => {
    const salidas = agruparFotosEnSalidas([
      foto('2026-11-21T20:00:00Z', 'a'), foto('2026-11-14T18:00:00Z', 'b'), foto('2026-11-21T17:00:00Z', 'c'),
      foto('2026-11-07T16:00:00Z', 'd'), foto('2026-11-14T19:00:00Z', 'e'), foto('2026-11-21T18:30:00Z', 'f'),
      foto('2026-11-07T15:00:00Z', 'g'),
    ]);
    expect(salidas.map((s) => s.dia)).toEqual(['2026-11-21', '2026-11-14', '2026-11-07']);
    expect(salidas[0].fotos.map((f) => f.nombre)).toEqual(['c', 'f', 'a']);
    expect(salidas.reduce((n, s) => n + s.fotos.length, 0)).toBe(7);
  });

  it('las fotos sin fecha van juntas en una salida aparte, al final', () => {
    const salidas = agruparFotosEnSalidas([foto(null, 'x'), foto('2026-11-21T20:00:00Z', 'a'), foto(null, 'y')]);
    expect(salidas).toHaveLength(2);
    expect(salidas[1]).toEqual({ dia: null, fotos: [foto(null, 'x'), foto(null, 'y')] });
  });

  it('la medianoche es la de Guatemala (UTC−6), no la de UTC', () => {
    // 23:30 del sábado 21 en Guatemala = 05:30 UTC del domingo 22: sigue siendo el 21.
    expect(diaEnGuatemala(new Date('2026-11-22T05:30:00Z'))).toBe('2026-11-21');
    expect(diaEnGuatemala(new Date('2026-11-22T06:00:00Z'))).toBe('2026-11-22');
    const salidas = agruparFotosEnSalidas([foto('2026-11-22T05:30:00Z', 'tarde'), foto('2026-11-21T22:00:00Z', 'antes')]);
    expect(salidas).toHaveLength(1);
  });

  it('sin fotos, sin salidas', () => {
    expect(agruparFotosEnSalidas([])).toEqual([]);
  });

  it('el texto cuenta bien', () => {
    expect(textoSalidasEncontradas(1)).toBe('Encontramos 1 salida');
    expect(textoSalidasEncontradas(3)).toBe('Encontramos 3 salidas');
    expect(textoSalidasEncontradas(0)).toBe('No encontramos fotos para subir');
  });
});

describe('Salidas: fecha de la foto (EXIF)', () => {
  it('lee DateTimeOriginal como hora de Guatemala', () => {
    expect(leerFechaDeFoto(jpegConExif({ original: '2026:11:21 18:30:00' }))?.toISOString()).toBe('2026-11-22T00:30:00.000Z');
  });

  it('funciona igual con el orden de bytes de los iPhone viejos (MM)', () => {
    expect(leerFechaDeFoto(jpegConExif({ original: '2026:11:21 18:30:00', orden: 'MM' }))?.toISOString()).toBe('2026-11-22T00:30:00.000Z');
  });

  it('si no hay DateTimeOriginal, usa DateTime; si hay las dos, manda la original', () => {
    expect(leerFechaDeFoto(jpegConExif({ fecha: '2026:10:31 10:00:00' }))?.toISOString()).toBe('2026-10-31T16:00:00.000Z');
    expect(leerFechaDeFoto(jpegConExif({ fecha: '2026:10:31 10:00:00', original: '2026:10:30 09:00:00' }))?.toISOString())
      .toBe('2026-10-30T15:00:00.000Z');
  });

  it('sin EXIF, sin fecha, roto o que no es JPEG: null (nunca truena)', () => {
    expect(leerFechaDeFoto(jpegConExif({}))).toBeNull();
    expect(leerFechaDeFoto(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]))).toBeNull();
    expect(leerFechaDeFoto(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
    expect(leerFechaDeFoto(jpegConExif({ original: '2026:11:21 18:30:00' }).slice(0, 40))).toBeNull();
    expect(leerFechaDeFoto(new Uint8Array())).toBeNull();
  });

  it('textos de fecha raros o vacíos (0000:00:00) no cuentan', () => {
    expect(fechaDeTextoExif('0000:00:00 00:00:00')).toBeNull();
    expect(fechaDeTextoExif('ayer')).toBeNull();
    expect(fechaDeTextoExif(null)).toBeNull();
  });
});

describe('Salidas: confirmar y subir', () => {
  it('el título ya viene puesto según el día, para solo confirmar', () => {
    expect(tituloSugerido('2026-11-21')).toBe('Salida del 21 nov 2026');
    expect(tituloSugerido(null)).toBe('Una salida');
    expect(textoDelDia('2026-01-05')).toBe('5 ene 2026');
    expect(textoDelDia(null)).toBe('Sin fecha');
  });

  it('el título se limpia y respeta 1 a 80 letras, como la base', () => {
    expect(tituloDeSalida('  Volcán   con el grupo ')).toBe('Volcán con el grupo');
    expect(tituloDeSalida('   ')).toBeNull();
    expect(tituloDeSalida('a'.repeat(81))).toBeNull();
    expect(tituloDeSalida('a'.repeat(80))).toHaveLength(80);
    expect(tituloDeSalida(null)).toBeNull();
  });

  it('solo pasa un día real AAAA-MM-DD; lo demás queda sin fecha', () => {
    expect(diaDeSalida('2026-11-21')).toBe('2026-11-21');
    expect(diaDeSalida('2026-02-30')).toBeNull();
    expect(diaDeSalida('21/11/2026')).toBeNull();
    expect(diaDeSalida('')).toBeNull();
  });

  it('la ruta va en la carpeta de la persona y de la salida, con un nombre limpio', () => {
    expect(rutaDeFotoDeSalida('p1', 's1', 'ab-c_1', 'image/jpeg')).toBe('p1/s1/ab-c_1.jpg');
    expect(rutaDeFotoDeSalida('p1', 's1', '../x y', 'image/webp')).toBe('p1/s1/xy.webp');
    expect(rutaDeFotoDeSalida('p1', 's1', '!!!', 'image/jpeg')).toBe('p1/s1/foto.jpg');
  });

  it('el avance dice cuál va subiendo y avisa al terminar', () => {
    expect(textoDeAvance(0, 5)).toBe('Subiendo 1 de 5 fotos…');
    expect(textoDeAvance(4, 5)).toBe('Subiendo 5 de 5 fotos…');
    expect(textoDeAvance(0, 1)).toBe('Subiendo 1 de 1 foto…');
    expect(textoDeAvance(5, 5)).toBe('¡Listo! Ya están en tu perfil.');
  });
});

describe('Ver más en Mis salidas', () => {
  it('muestra 12 si no piden nada o piden algo raro', () => {
    for (const pedido of [undefined, '', 'mil', '-5', '0', ['24'], '24.5', '99999']) expect(cuantasSalidasMostrar(pedido)).toBe(12);
  });
  it('redondea hacia arriba a la tanda de 12 y no pasa de 120', () => {
    expect(cuantasSalidasMostrar('24')).toBe(24);
    expect(cuantasSalidasMostrar('13')).toBe(24);
    expect(cuantasSalidasMostrar('120')).toBe(120);
    expect(cuantasSalidasMostrar('500')).toBe(120);
  });
  it('ofrece la siguiente tanda solo si hay más y no se llegó al máximo', () => {
    expect(siguienteTandaDeSalidas(12, true)).toBe(24);
    expect(siguienteTandaDeSalidas(12, false)).toBeNull();
    expect(siguienteTandaDeSalidas(108, true)).toBe(120);
    expect(siguienteTandaDeSalidas(120, true)).toBeNull();
  });
});

describe('Salida ligada al encuentro de DORA de ese día', () => {
  // 30 nov 2026, 19:00 en Guatemala = 1 dic 01:00 UTC.
  const llegada = (eventoId: string, iso: string, verificada = true, cancelado = false) => ({ eventoId, iniciaEn: new Date(iso), verificada, cancelado });

  it('liga la salida al encuentro de ese día en hora de Guatemala, no en UTC', () => {
    expect(encuentroDeLaSalida('2026-11-30', [llegada('a', '2026-12-01T01:00:00Z')])).toBe('a');
    expect(encuentroDeLaSalida('2026-12-01', [llegada('a', '2026-12-01T01:00:00Z')])).toBeNull();
  });

  it('sin día o sin llegadas ese día, no la liga a nada', () => {
    expect(encuentroDeLaSalida(null, [llegada('a', '2026-12-01T01:00:00Z')])).toBeNull();
    expect(encuentroDeLaSalida('2026-11-30', [])).toBeNull();
    expect(encuentroDeLaSalida('2026-11-29', [llegada('a', '2026-12-01T01:00:00Z')])).toBeNull();
  });

  it('las ganas canceladas no cuentan', () => {
    expect(encuentroDeLaSalida('2026-11-30', [llegada('a', '2026-11-30T20:00:00Z', true, true)])).toBeNull();
  });

  it('con dos encuentros ese día prefiere la llegada verificada y, entre iguales, el más temprano', () => {
    const tarde = llegada('tarde', '2026-12-01T01:00:00Z');
    const manana = llegada('manana', '2026-11-30T15:00:00Z', false);
    expect(encuentroDeLaSalida('2026-11-30', [manana, tarde])).toBe('tarde');
    expect(encuentroDeLaSalida('2026-11-30', [tarde, llegada('mediodia', '2026-11-30T18:00:00Z')])).toBe('mediodia');
  });
});

describe('Perfil de otra persona (/personas/[id])', () => {
  const MIO = '11111111-1111-4111-8111-111111111111';
  const OTRO = '22222222-2222-4222-8222-222222222222';
  it('mi propio id lleva a mi perfil', () => expect(vistaDePersona(MIO, MIO)).toBe('mi-perfil'));
  it('el id de otra persona muestra su perfil', () => expect(vistaDePersona(OTRO, MIO)).toBe('otra-persona'));
  it('un id que no es uuid no existe (ni se le pregunta a la base)', () => {
    expect(vistaDePersona('ana', MIO)).toBe('no-existe');
    expect(vistaDePersona("1' or '1'='1", MIO)).toBe('no-existe');
  });
});

describe('rutaDePersona', () => {
  const MIO = '11111111-1111-4111-8111-111111111111';
  const OTRO = '22222222-2222-4222-8222-222222222222';
  it('mi cara lleva a mi perfil', () => expect(rutaDePersona(MIO, MIO)).toBe('/perfil'));
  it('la cara de otra persona lleva a su página', () => expect(rutaDePersona(OTRO, MIO)).toBe(`/personas/${OTRO}`));
});
