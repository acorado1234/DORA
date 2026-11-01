/**
 * MAPA (acceso a datos): busca lugares reales en OpenStreetMap con la API pública de Photon
 * (https://photon.komoot.io). Gratis, sin clave y sin cobros (decisión de Adrián, 31 oct 2026).
 * Se llama solo desde el servidor, limitado a Guatemala y a tipos públicos, y nunca con la
 * ubicación de la persona. Las búsquedas se guardan un día para cuidar el uso justo del servicio.
 * Si mañana hace falta otra fuente, se suma aquí y nada más cambia.
 */
import 'server-only';
import { cacheLife } from 'next/cache';
import {
  BUSQUEDA_MAX, BUSQUEDA_MIN, GUATEMALA, lugaresDesdePhoton, normalizarBusqueda, TIPOS_PUBLICOS_OSM,
  type LugarDelMapa, type ResultadoPhoton,
} from '@/dominio/lugares';

const PHOTON = 'https://photon.komoot.io/api/';
const QUIEN_PREGUNTA = 'DORA/1.0 (https://dora-eight-sable.vercel.app)';
const ESPERA_MAXIMA_MS = 5_000;

export type BusquedaEnMapa = { lugares: LugarDelMapa[]; sinConexion: boolean };

/** Solo para los recorridos: lugares de prueba en vez del mapa real, y solo con una base local. */
const LUGARES_SIMULADOS: LugarDelMapa[] = [
  { osmId: 'node/9000000001', nombre: 'Café del Mapa de prueba', tipoOsm: 'amenity=cafe', direccion: 'Avenida de prueba 1-23, Zona 4', zona: 'Zona 4', latitud: 14.62, longitud: -90.51 },
  { osmId: 'way/9000000002', nombre: 'Biblioteca del Mapa de prueba', tipoOsm: 'amenity=library', direccion: 'Calle de prueba 4-56, Zona 1', zona: 'Zona 1', latitud: 14.64, longitud: -90.51 },
];

function usaLugaresSimulados(): boolean {
  if (process.env.DORA_LUGARES_SIMULADOS !== '1') return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\b/.test(url);
}

async function consultarPhoton(texto: string): Promise<ResultadoPhoton[]> {
  'use cache';
  cacheLife('days');
  const url = new URL(PHOTON);
  url.searchParams.set('q', texto);
  url.searchParams.set('limit', '15');
  url.searchParams.set('bbox', `${GUATEMALA.oeste},${GUATEMALA.sur},${GUATEMALA.este},${GUATEMALA.norte}`);
  for (const t of TIPOS_PUBLICOS_OSM) url.searchParams.append('osm_tag', t.etiqueta.replace('=', ':'));
  const respuesta = await fetch(url, { headers: { 'User-Agent': QUIEN_PREGUNTA }, signal: AbortSignal.timeout(ESPERA_MAXIMA_MS) });
  if (!respuesta.ok) throw new Error(`El mapa respondió ${respuesta.status}`);
  const datos = (await respuesta.json()) as { features?: ResultadoPhoton[] };
  return datos.features ?? [];
}

/** Lugares públicos de Guatemala que coinciden con lo escrito. Si el mapa no responde, lo dice. */
export async function buscarEnMapa(textoEscrito: string): Promise<BusquedaEnMapa> {
  const texto = normalizarBusqueda(textoEscrito).slice(0, BUSQUEDA_MAX);
  if (texto.length < BUSQUEDA_MIN) return { lugares: [], sinConexion: false };
  if (usaLugaresSimulados()) {
    return { lugares: LUGARES_SIMULADOS.filter((l) => normalizarBusqueda(l.nombre).includes(texto)), sinConexion: false };
  }
  try {
    return { lugares: lugaresDesdePhoton(await consultarPhoton(texto)).slice(0, 8), sinConexion: false };
  } catch {
    return { lugares: [], sinConexion: true };
  }
}
