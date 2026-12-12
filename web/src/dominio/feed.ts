/**
 * FEED (reglas): "Para vos", el perfil de una comunidad (publicaciones con fotos, me gusta, seguidores)
 * y la tarjeta de una persona (frase y fotos). Lo mismo revisa la base
 * (migración 20261205230000_comunidad_como_perfil.sql). Funciones puras: se prueban en feed.test.ts.
 */
import { avisoEnTexto, ocultarNumeros } from './contacto';
import { limpiarTexto } from './publicaciones';

export const FOTOS_POR_PUBLICACION = 10;
export const FOTOS_DE_PERFIL = 6;
export const TEXTO_DE_FOTO_MAX = 2200;
export const FRASE_MAX = 140;

/** Dónde vive la foto de una publicación: <comunidad>/<publicación>/<nombre>.<jpg|webp>. La base exige esta forma. */
export function rutaDeFotoDePublicacion(comunidadId: string, publicacionId: string, nombre: string, tipo: 'image/jpeg' | 'image/webp'): string {
  return `${comunidadId}/${publicacionId}/${nombreDeArchivo(nombre)}.${extension(tipo)}`;
}

/** Dónde vive una foto del perfil: <perfil>/<nombre>.<jpg|webp>. */
export function rutaDeFotoDePerfil(perfilId: string, nombre: string, tipo: 'image/jpeg' | 'image/webp'): string {
  return `${perfilId}/${nombreDeArchivo(nombre)}.${extension(tipo)}`;
}

function nombreDeArchivo(nombre: string): string {
  return nombre.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'foto';
}

function extension(tipo: 'image/jpeg' | 'image/webp'): string {
  return tipo === 'image/webp' ? 'webp' : 'jpg';
}

/** El texto de una publicación con fotos: opcional, limpio y con los números ocultos. Vacío = null. */
export function prepararTextoDeFoto(texto: string): string | null {
  const limpio = ocultarNumeros(limpiarTexto(texto));
  return limpio ? limpio.slice(0, TEXTO_DE_FOTO_MAX) : null;
}

/** Por qué no se puede publicar (o null): hace falta al menos una foto; los grupos de chat no se publican. */
export function errorAlPublicarFotos(fotos: number, texto: string): string | null {
  if (fotos < 1) return 'Elegí al menos una foto.';
  if (fotos > FOTOS_POR_PUBLICACION) return `Van hasta ${FOTOS_POR_PUBLICACION} fotos por publicación.`;
  return avisoEnTexto(limpiarTexto(texto));
}

/** La frase del perfil: una línea, sin números de teléfono. Vacía = null. */
export function prepararFrase(frase: string): string | null {
  const limpia = ocultarNumeros(frase.replace(/\s+/g, ' ').trim());
  return limpia ? limpia.slice(0, FRASE_MAX) : null;
}

/** Números como en las apps grandes: 999 · 1.2 k · 12 k · 1.5 M. */
export function cifraCorta(n: number): string {
  if (n < 1000) return String(Math.max(0, Math.trunc(n)));
  if (n < 1_000_000) return `${recortar(n / 1000)} k`;
  return `${recortar(n / 1_000_000)} M`;
}

function recortar(valor: number): string {
  return valor >= 10 ? String(Math.floor(valor)) : String(Math.floor(valor * 10) / 10);
}

/** "1 me gusta" / "12 me gusta". */
export function textoMeGusta(n: number): string {
  return `${cifraCorta(n)} me gusta`;
}

/** El número de seguidores con su palabra, para leer en voz alta. */
export function textoSeguidores(n: number): string {
  return n === 1 ? '1 seguidor' : `${cifraCorta(n)} seguidores`;
}

/** "12 salidas verificadas" (solo se muestra con 3 o más: así lo manda la base). */
export function textoSalidasVerificadas(n: number): string | null {
  return n >= 3 ? `${n} salidas verificadas` : null;
}

export type FilaDeFotoDePerfil = { perfilId: string; ruta: string; orden: number };

/** La foto de adelante de cada persona (la de menor orden): la que sale en sus caras. Quien no tiene, no aparece. */
export function fotoDeAdelantePorPerfil(filas: readonly FilaDeFotoDePerfil[]): Map<string, string> {
  const adelante = new Map<string, FilaDeFotoDePerfil>();
  for (const f of filas) {
    const actual = adelante.get(f.perfilId);
    if (!actual || f.orden < actual.orden) adelante.set(f.perfilId, f);
  }
  return new Map([...adelante].map(([id, f]) => [id, f.ruta]));
}
