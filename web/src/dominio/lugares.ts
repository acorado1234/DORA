/**
 * LUGARES (reglas): el catálogo de lugares públicos donde se puede hacer un presencial
 * (regla de fuego 2). Entran desde el mapa (OpenStreetMap) al armar unas ganas, en revisión,
 * o los agrega un admin. Aquí se revisa lo que llega.
 * Los límites copian los de la base (migración 20261020160000), que vuelve a revisar todo.
 */

export const TIPOS_LUGAR = [
  { id: 'biblioteca', nombre: 'Biblioteca' },
  { id: 'cafe', nombre: 'Café o restaurante' },
  { id: 'coworking', nombre: 'Coworking' },
  { id: 'municipal', nombre: 'Espacio municipal' },
  { id: 'institucion', nombre: 'Colegio o universidad' },
  { id: 'otro', nombre: 'Otro lugar público' },
] as const;

export type TipoLugar = (typeof TIPOS_LUGAR)[number]['id'];

export const NOMBRE_LUGAR_MIN = 3;
export const NOMBRE_LUGAR_MAX = 80;
export const DIRECCION_LUGAR_MIN = 5;
export const DIRECCION_LUGAR_MAX = 200;
export const ZONA_LUGAR_MAX = 80;

export type DatosLugar = { nombre: string; tipo: string; direccion: string; zona: string; seConsume: boolean };
export type ErroresLugar = Partial<Record<keyof DatosLugar, string>>;

export function nombreDeTipo(tipo: string): string {
  return TIPOS_LUGAR.find((t) => t.id === tipo)?.nombre ?? 'Lugar público';
}

function esTipoValido(tipo: string): tipo is TipoLugar {
  return TIPOS_LUGAR.some((t) => t.id === tipo);
}

function limpiar(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim();
}

export function leerLugarDelFormulario(formulario: FormData): DatosLugar {
  const texto = (campo: string) => String(formulario.get(campo) ?? '');
  return {
    nombre: texto('nombre'), tipo: texto('tipo'), direccion: texto('direccion'), zona: texto('zona'),
    seConsume: formulario.get('seConsume') === 'si',
  };
}

/** Lo que de verdad se guarda: sin espacios de más. */
export function prepararLugar(d: DatosLugar): DatosLugar {
  return { ...d, nombre: limpiar(d.nombre), direccion: limpiar(d.direccion), zona: limpiar(d.zona) };
}

export function validarLugar(d: DatosLugar): ErroresLugar {
  const e: ErroresLugar = {};
  const nombre = limpiar(d.nombre);
  if (nombre.length < NOMBRE_LUGAR_MIN) e.nombre = `Ponele un nombre de al menos ${NOMBRE_LUGAR_MIN} letras.`;
  else if (nombre.length > NOMBRE_LUGAR_MAX) e.nombre = `Máximo ${NOMBRE_LUGAR_MAX} letras.`;
  if (!esTipoValido(d.tipo)) e.tipo = 'Elegí qué tipo de lugar es.';
  const direccion = limpiar(d.direccion);
  if (direccion.length < DIRECCION_LUGAR_MIN) e.direccion = 'Escribí la dirección para que la gente llegue.';
  else if (direccion.length > DIRECCION_LUGAR_MAX) e.direccion = `Máximo ${DIRECCION_LUGAR_MAX} letras.`;
  const zona = limpiar(d.zona);
  if (!zona) e.zona = 'Escribí la zona o el municipio.';
  else if (zona.length > ZONA_LUGAR_MAX) e.zona = `Máximo ${ZONA_LUGAR_MAX} letras.`;
  return e;
}

/* ===== Lugares desde el mapa (OpenStreetMap, decisión del 31 oct 2026) =====
 * Quien organiza busca el lugar en el mapa y lo elige. Solo se aceptan tipos públicos
 * con gente y encargado (regla de fuego 2). La base revisa lo mismo en proponer_lugar(). */

/** Etiquetas de OpenStreetMap que DORA acepta, con su nombre para la gente. Igual que en la base. */
export const TIPOS_PUBLICOS_OSM = [
  { etiqueta: 'amenity=cafe', nombre: 'Café' },
  { etiqueta: 'amenity=restaurant', nombre: 'Restaurante' },
  { etiqueta: 'shop=mall', nombre: 'Centro comercial' },
  { etiqueta: 'amenity=library', nombre: 'Biblioteca' },
  { etiqueta: 'amenity=university', nombre: 'Universidad' },
  { etiqueta: 'amenity=college', nombre: 'Instituto' },
  { etiqueta: 'office=coworking', nombre: 'Coworking' },
  { etiqueta: 'amenity=coworking_space', nombre: 'Coworking' },
  { etiqueta: 'tourism=museum', nombre: 'Museo' },
  { etiqueta: 'leisure=fitness_centre', nombre: 'Gimnasio' },
  { etiqueta: 'leisure=park', nombre: 'Parque' },
] as const;

/** Un lugar real del mapa, listo para proponerlo. Las coordenadas son del LUGAR, nunca de personas. */
export type LugarDelMapa = {
  osmId: string;      // "node/123", "way/456"
  nombre: string;
  tipoOsm: string;    // "amenity=cafe"
  direccion: string;
  zona: string;
  latitud: number;
  longitud: number;
};

/** Guatemala, para que nadie proponga un lugar de otro país. Igual que en la base. */
export const GUATEMALA = { oeste: -92.5, sur: 13.5, este: -88, norte: 18 } as const;

const FORMA_OSM_ID = /^(node|way|relation)\/\d{1,15}$/;
const TIPO_OSM: Record<string, string> = { N: 'node', W: 'way', R: 'relation' };
const NOMBRE_LUGAR_DB_MAX = 120;

export function esTipoPublico(etiqueta: string): boolean {
  return TIPOS_PUBLICOS_OSM.some((t) => t.etiqueta === etiqueta);
}

export function nombreDeTipoOsm(etiqueta: string | null): string {
  return TIPOS_PUBLICOS_OSM.find((t) => t.etiqueta === etiqueta)?.nombre ?? 'Lugar público';
}

function enGuatemala(latitud: number, longitud: number): boolean {
  return latitud >= GUATEMALA.sur && latitud <= GUATEMALA.norte && longitud >= GUATEMALA.oeste && longitud <= GUATEMALA.este;
}

/** ¿Se puede proponer tal cual? Revisa forma, tipo, largos y que esté en Guatemala. */
export function esLugarDelMapaValido(l: LugarDelMapa): boolean {
  const nombre = limpiar(l.nombre);
  const direccion = limpiar(l.direccion);
  return FORMA_OSM_ID.test(l.osmId)
    && esTipoPublico(l.tipoOsm)
    && nombre.length >= NOMBRE_LUGAR_MIN && nombre.length <= NOMBRE_LUGAR_DB_MAX
    && direccion.length >= DIRECCION_LUGAR_MIN && direccion.length <= DIRECCION_LUGAR_MAX
    && limpiar(l.zona).length <= ZONA_LUGAR_MAX
    && Number.isFinite(l.latitud) && Number.isFinite(l.longitud) && enGuatemala(l.latitud, l.longitud);
}

type PropiedadesPhoton = {
  osm_type?: string; osm_id?: number; osm_key?: string; osm_value?: string; name?: string;
  street?: string; housenumber?: string; district?: string; locality?: string; city?: string; county?: string; state?: string;
  countrycode?: string;
};
export type ResultadoPhoton = { geometry?: { coordinates?: number[] }; properties?: PropiedadesPhoton };

/** "6a avenida 1-23, Zona 10, Guatemala": lo que sepa el mapa, sin repetir partes. */
function direccionDe(p: PropiedadesPhoton): string {
  const calle = [p.street, p.housenumber].filter(Boolean).join(' ');
  const partes = [calle, p.district ?? p.locality, p.city ?? p.county ?? p.state].filter((x): x is string => !!x && x.trim() !== '');
  const sinRepetir = partes.filter((x, i) => partes.indexOf(x) === i);
  return limpiar(sinRepetir.join(', ')).slice(0, DIRECCION_LUGAR_MAX);
}

/** Convierte un resultado de Photon (OpenStreetMap) en un lugar, o null si DORA no lo acepta. */
export function lugarDesdePhoton(r: ResultadoPhoton): LugarDelMapa | null {
  const p = r.properties ?? {};
  const [longitud, latitud] = r.geometry?.coordinates ?? [];
  const tipo = p.osm_type ? TIPO_OSM[p.osm_type] : undefined;
  if (!tipo || !p.osm_id || !p.name || p.countrycode?.toUpperCase() !== 'GT') return null;
  const direccion = direccionDe(p);
  const lugar: LugarDelMapa = {
    osmId: `${tipo}/${p.osm_id}`,
    nombre: limpiar(p.name).slice(0, NOMBRE_LUGAR_DB_MAX),
    tipoOsm: `${p.osm_key}=${p.osm_value}`,
    direccion: direccion.length >= DIRECCION_LUGAR_MIN ? direccion : 'Guatemala',
    zona: limpiar(p.district ?? p.locality ?? p.city ?? '').slice(0, ZONA_LUGAR_MAX),
    latitud: Number(latitud),
    longitud: Number(longitud),
  };
  return esLugarDelMapaValido(lugar) ? lugar : null;
}

/** Los lugares aceptables de una búsqueda, sin repetidos. */
export function lugaresDesdePhoton(resultados: ResultadoPhoton[]): LugarDelMapa[] {
  const vistos = new Set<string>();
  return resultados.flatMap((r) => {
    const l = lugarDesdePhoton(r);
    if (!l || vistos.has(l.osmId)) return [];
    vistos.add(l.osmId);
    return [l];
  });
}

/** El lugar del mapa que eligió quien organiza (viaja en el formulario como JSON). */
export function leerLugarDelMapa(formulario: FormData): LugarDelMapa | null {
  const texto = String(formulario.get('lugarDelMapa') ?? '');
  if (!texto || texto.length > 2000) return null;
  try {
    const d = JSON.parse(texto) as Partial<LugarDelMapa>;
    const lugar: LugarDelMapa = {
      osmId: String(d.osmId ?? ''), nombre: limpiar(String(d.nombre ?? '')), tipoOsm: String(d.tipoOsm ?? ''),
      direccion: limpiar(String(d.direccion ?? '')), zona: limpiar(String(d.zona ?? '')),
      latitud: Number(d.latitud), longitud: Number(d.longitud),
    };
    return esLugarDelMapaValido(lugar) ? lugar : null;
  } catch {
    return null;
  }
}

/** Para buscar sin importar tildes ni mayúsculas: "Café" encuentra "cafe". */
export function normalizarBusqueda(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** en_revision: llegó del mapa con unas ganas; aprobado: está en el catálogo; rechazado: no se usa. */
export type EstadoLugar = 'en_revision' | 'aprobado' | 'rechazado';

/** El lugar en el mapa de OpenStreetMap, para que quien revisa vea que existe. */
export function enlaceEnMapa(osmId: string | null): string | null {
  return osmId && FORMA_OSM_ID.test(osmId) ? `https://www.openstreetmap.org/${osmId}` : null;
}

export const BUSQUEDA_MIN = 3;
export const BUSQUEDA_MAX = 80;
