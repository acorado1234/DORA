import { describe, expect, it } from 'vitest';
import { agruparFotosEnSalidas, diaEnGuatemala, fechaDeTextoExif, leerFechaDeFoto, textoSalidasEncontradas } from './salidas';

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
