/**
 * SALIDAS (reglas): lo que una persona ya hizo, con DORA o sin DORA, contado con sus fotos.
 * Aquí vive lo que no necesita la base: leer la fecha de una foto y agrupar las fotos en
 * salidas (una por día de Guatemala). La tabla y el bucket están en la migración 20261202090000_mis_salidas.sql; la pantalla, en componentes/perfil/SubirSalidas.tsx.
 * La ubicación nunca sale del teléfono: solo se lee la fecha; la foto se vuelve a dibujar antes de subir.
 */
import { esIdValido } from './ids';

/** Guatemala no cambia de hora: siempre UTC−6. */
const DESFASE_GUATEMALA_MS = -6 * 3_600_000;

export const AVISO_ANTES_DE_SUBIR_SALIDAS = 'Subí fotos tuyas o de tu grupo. Nunca subás fotos donde se vea la cara de alguien menor de edad.';

export type FotoConFecha = { fecha: Date | null };

/** Una salida propuesta: las fotos de un mismo día. `dia` es AAAA-MM-DD en Guatemala, o null si no tienen fecha. */
export type SalidaPropuesta<F extends FotoConFecha> = { dia: string | null; fotos: F[] };

/** AAAA-MM-DD del día en Guatemala (a medianoche de Guatemala cambia el día, no a medianoche UTC). */
export function diaEnGuatemala(fecha: Date): string {
  return new Date(fecha.getTime() + DESFASE_GUATEMALA_MS).toISOString().slice(0, 10);
}

/** Una salida por día, de la más reciente a la más vieja; las fotos sin fecha van juntas al final. Dentro, en orden de hora. */
export function agruparFotosEnSalidas<F extends FotoConFecha>(fotos: F[]): SalidaPropuesta<F>[] {
  const porDia = new Map<string, F[]>();
  const sinFecha: F[] = [];
  for (const foto of fotos) {
    if (!foto.fecha) { sinFecha.push(foto); continue; }
    const dia = diaEnGuatemala(foto.fecha);
    porDia.set(dia, [...(porDia.get(dia) ?? []), foto]);
  }
  const conFecha = [...porDia.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dia, delDia]) => ({ dia, fotos: ordenarPorHora(delDia) }));
  return sinFecha.length ? [...conFecha, { dia: null, fotos: sinFecha }] : conFecha;
}

function ordenarPorHora<F extends FotoConFecha>(fotos: F[]): F[] {
  return [...fotos].sort((a, b) => (a.fecha?.getTime() ?? 0) - (b.fecha?.getTime() ?? 0));
}

/** "Encontramos 1 salida" / "Encontramos 3 salidas". */
export function textoSalidasEncontradas(cuantas: number): string {
  if (cuantas === 0) return 'No encontramos fotos para subir';
  return `Encontramos ${cuantas} ${cuantas === 1 ? 'salida' : 'salidas'}`;
}

/** Fotos por tanda: alcanza para un buen recuerdo de varios días y no deja el teléfono subiendo media hora. */
export const FOTOS_POR_TANDA = 30;
export const LARGO_MAXIMO_TITULO_SALIDA = 80;
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "21 nov 2026" a partir de AAAA-MM-DD; sin día, "Sin fecha". */
export function textoDelDia(dia: string | null): string {
  const partes = dia?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!partes) return 'Sin fecha';
  return `${Number(partes[3])} ${MESES_CORTOS[Number(partes[2]) - 1]} ${partes[1]}`;
}

/** El título que ya viene puesto, para que la persona solo confirme: "Salida del 21 nov 2026" o "Una salida". */
export function tituloSugerido(dia: string | null): string {
  return dia ? `Salida del ${textoDelDia(dia)}` : 'Una salida';
}

/** El título limpio (sin espacios de más), o null si queda vacío o pasa de 80 letras: la base exige lo mismo. */
export function tituloDeSalida(texto: unknown): string | null {
  const limpio = typeof texto === 'string' ? texto.replace(/\s+/g, ' ').trim() : '';
  return limpio.length >= 1 && limpio.length <= LARGO_MAXIMO_TITULO_SALIDA ? limpio : null;
}

/** AAAA-MM-DD válido o null ("sin fecha"). Lo que llega del teléfono se revisa antes de guardarlo. */
export function diaDeSalida(texto: unknown): string | null {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
  return new Date(`${texto}T12:00:00Z`).toISOString().slice(0, 10) === texto ? texto : null;
}

/** Dónde vive la foto en el bucket privado: <perfil>/<salida>/<nombre>.<jpg|webp>. La base exige esta forma. */
export function rutaDeFotoDeSalida(perfilId: string, salidaId: string, nombre: string, tipo: 'image/jpeg' | 'image/webp'): string {
  const limpio = nombre.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'foto';
  return `${perfilId}/${salidaId}/${limpio}.${tipo === 'image/webp' ? 'webp' : 'jpg'}`;
}

/** "Subiendo 2 de 5 fotos…" mientras sube; "¡Listo! Ya están en tu perfil." al terminar. */
export function textoDeAvance(subidas: number, total: number): string {
  if (total > 0 && subidas >= total) return '¡Listo! Ya están en tu perfil.';
  return `Subiendo ${Math.min(subidas + 1, total)} de ${total} ${total === 1 ? 'foto' : 'fotos'}…`;
}

// --- Fecha de la foto (EXIF de un JPEG). Solo se lee la fecha: nada de GPS. ---

const ETIQUETA_FECHA_ORIGINAL = 0x9003;
const ETIQUETA_FECHA = 0x0132;
const ETIQUETA_BLOQUE_EXIF = 0x8769;

/**
 * La fecha en que se tomó la foto (DateTimeOriginal; si falta, DateTime), o null.
 * El EXIF guarda la hora del teléfono sin zona: se toma como hora de Guatemala.
 */
export function leerFechaDeFoto(bytes: Uint8Array): Date | null {
  const tiff = buscarBloqueTiff(bytes);
  if (!tiff) return null;
  const leer = lectorTiff(bytes, tiff);
  if (!leer) return null;
  const ifd0 = tiff + leer.u32(tiff + 4);
  const bloqueExif = buscarEtiqueta(bytes, leer, ifd0, ETIQUETA_BLOQUE_EXIF);
  const original = bloqueExif === null ? null : textoDeEtiqueta(bytes, leer, tiff, tiff + leer.u32(bloqueExif + 8), ETIQUETA_FECHA_ORIGINAL);
  return fechaDeTextoExif(original ?? textoDeEtiqueta(bytes, leer, tiff, ifd0, ETIQUETA_FECHA));
}

/** "2026:11:21 18:30:00" (hora de Guatemala) → Date. Cualquier otra cosa → null. */
export function fechaDeTextoExif(texto: string | null): Date | null {
  const partes = texto?.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
  if (!partes) return null;
  const [anio, mes, dia, hora, minuto, segundo] = partes.slice(1).map(Number);
  if (anio < 1990 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  return new Date(Date.UTC(anio, mes - 1, dia, hora, minuto, segundo) - DESFASE_GUATEMALA_MS);
}

type LectorTiff = { u16: (i: number) => number; u32: (i: number) => number };

/** Recorre los segmentos del JPEG hasta el APP1 "Exif" y devuelve dónde empieza su TIFF. */
function buscarBloqueTiff(bytes: Uint8Array): number | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 4 <= bytes.length && bytes[i] === 0xff) {
    const marca = bytes[i + 1];
    const largo = (bytes[i + 2] << 8) | bytes[i + 3];
    if (marca === 0xda) return null;
    if (marca === 0xe1 && textoAscii(bytes, i + 4, 4) === 'Exif') return i + 10;
    i += 2 + largo;
  }
  return null;
}

function lectorTiff(bytes: Uint8Array, tiff: number): LectorTiff | null {
  const orden = textoAscii(bytes, tiff, 2);
  if (orden !== 'II' && orden !== 'MM') return null;
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const little = orden === 'II';
  const dentro = (i: number, n: number) => i >= 0 && i + n <= bytes.length;
  return {
    u16: (i) => (dentro(i, 2) ? vista.getUint16(i, little) : 0),
    u32: (i) => (dentro(i, 4) ? vista.getUint32(i, little) : 0),
  };
}

/** Posición de la entrada con esa etiqueta dentro de un IFD, o null. */
function buscarEtiqueta(bytes: Uint8Array, leer: LectorTiff, ifd: number, etiqueta: number): number | null {
  const entradas = leer.u16(ifd);
  for (let n = 0; n < entradas; n++) {
    const entrada = ifd + 2 + n * 12;
    if (entrada + 12 > bytes.length) return null;
    if (leer.u16(entrada) === etiqueta) return entrada;
  }
  return null;
}

function textoDeEtiqueta(bytes: Uint8Array, leer: LectorTiff, tiff: number, ifd: number, etiqueta: number): string | null {
  const entrada = buscarEtiqueta(bytes, leer, ifd, etiqueta);
  if (entrada === null) return null;
  const largo = leer.u32(entrada + 4);
  const desde = largo > 4 ? tiff + leer.u32(entrada + 8) : entrada + 8;
  return textoAscii(bytes, desde, Math.min(largo, 32));
}

function textoAscii(bytes: Uint8Array, desde: number, largo: number): string {
  return String.fromCharCode(...bytes.subarray(desde, desde + largo)).replace(/\0+$/, '');
}

/** "Ver más" en Mis salidas: de 12 en 12 y nunca más de 120 de una vez (la lista no se vuelve infinita). */
export const SALIDAS_POR_TANDA = 12;
export const MAXIMO_SALIDAS_A_LA_VEZ = 120;

/** Cuántas salidas mostrar según el ?salidas= de la dirección: múltiplo de 12, entre 12 y 120; cualquier otra cosa, 12. */
export function cuantasSalidasMostrar(pedido: unknown): number {
  const numero = typeof pedido === 'string' && /^\d{1,4}$/.test(pedido) ? Number(pedido) : 0;
  const redondeado = Math.ceil(numero / SALIDAS_POR_TANDA) * SALIDAS_POR_TANDA;
  return Math.min(MAXIMO_SALIDAS_A_LA_VEZ, Math.max(SALIDAS_POR_TANDA, redondeado));
}

/** La siguiente tanda para el enlace "Ver más", o null si ya no hay más o se llegó al máximo. */
export function siguienteTandaDeSalidas(mostradas: number, hayMas: boolean): number | null {
  if (!hayMas || mostradas >= MAXIMO_SALIDAS_A_LA_VEZ) return null;
  return Math.min(MAXIMO_SALIDAS_A_LA_VEZ, mostradas + SALIDAS_POR_TANDA);
}

/** Una llegada mía a unas ganas de DORA, con lo justo para saber si una salida fue ahí. */
export type LlegadaParaSalida = { eventoId: string; iniciaEn: Date; verificada: boolean; cancelado: boolean };

/**
 * El encuentro de DORA al que la persona llegó ese día (hora de Guatemala), para ligarlo a la salida que sube.
 * Prefiere la llegada verificada y, entre iguales, la más temprana. Sin día, o sin llegadas ese día, null.
 * Las ganas canceladas no cuentan. La ✓ no se decide aquí: la calcula la base con salida_verificada().
 */
export function encuentroDeLaSalida(dia: string | null, llegadas: LlegadaParaSalida[]): string | null {
  if (!dia) return null;
  const delDia = llegadas
    .filter((l) => !l.cancelado && diaEnGuatemala(l.iniciaEn) === dia)
    .sort((a, b) => Number(b.verificada) - Number(a.verificada) || a.iniciaEn.getTime() - b.iniciaEn.getTime());
  return delDia[0]?.eventoId ?? null;
}

/** Qué muestra /personas/[id]: si es uno mismo, su perfil; si el id no sirve, "no existe"; si no, el perfil de la otra persona. */
export type VistaDePersona = 'mi-perfil' | 'no-existe' | 'otra-persona';

export function vistaDePersona(idPedido: string, miId: string): VistaDePersona {
  if (idPedido === miId) return 'mi-perfil';
  return esIdValido(idPedido) ? 'otra-persona' : 'no-existe';
}

/** A dónde lleva tocar la cara de alguien en "Quiénes van" o "Quiénes están": la propia, a /perfil; la de otra persona, a /personas/[id]. */
export function rutaDePersona(perfilId: string, miId: string): string {
  return perfilId === miId ? '/perfil' : `/personas/${perfilId}`;
}
