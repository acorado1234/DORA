/**
 * LUGARES (acceso a datos): el catálogo de lugares públicos para los presenciales.
 * Todos leen los aprobados y activos. Quien arma unas ganas propone un lugar del mapa
 * (queda en revisión, con proponer_lugar()); solo un admin ve los apagados, agrega y apaga
 * o enciende (lo hace cumplir la base con es_admin()). Aquí solo se pide y se traduce.
 */
import 'server-only';
import type { DatosLugar, EstadoLugar, LugarDelMapa } from '@/dominio/lugares';
import { cortarPagina, TAMANO_PAGINA, type Cursor, type Pagina } from '@/dominio/paginas';
import { fallo } from './fallo';
import { despuesDe } from './paginas';
import { crearClienteServidor } from './supabase/servidor';

export type Lugar = {
  id: string; nombre: string; tipo: string; direccion: string; zona: string | null; seConsume: boolean;
  /** Con techo: puede ser el plan B "Si llueve" (dominio/si-llueve.ts). Solo un admin lo cambia. */
  techado: boolean;
  osmId: string | null; tipoOsm: string | null; estado: EstadoLugar;
  /** Coordenadas del LUGAR (nunca de personas): para verificar "Ya llegué" en el teléfono. */
  latitud: number | null; longitud: number | null;
};
export type LugarConEstado = Lugar & { activo: boolean };

const CAMPOS_LUGAR = 'id, nombre, tipo, direccion, zona, se_consume, techado, activo, estado, osm_id, tipo_osm, latitud, longitud';
type FilaLugar = {
  id: string; nombre: string; tipo: string; direccion: string; zona: string | null; se_consume: boolean; techado: boolean; activo: boolean;
  estado: string; osm_id: string | null; tipo_osm: string | null; latitud: number | null; longitud: number | null;
};

function aLugar(l: FilaLugar): LugarConEstado {
  return {
    id: l.id, nombre: l.nombre, tipo: l.tipo, direccion: l.direccion, zona: l.zona, seConsume: l.se_consume, techado: l.techado, activo: l.activo,
    osmId: l.osm_id, tipoOsm: l.tipo_osm, estado: l.estado as EstadoLugar, latitud: l.latitud, longitud: l.longitud,
  };
}

/** El catálogo para armar unas ganas: solo lugares aprobados y activos. */
export async function lugaresActivos(): Promise<Lugar[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('lugares').select(CAMPOS_LUGAR).eq('activo', true).eq('estado', 'aprobado').order('nombre');
  if (error) fallo('leer los lugares', error);
  return (data as FilaLugar[]).map(aLugar);
}

export async function obtenerLugar(id: string): Promise<Lugar | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('lugares').select(CAMPOS_LUGAR).eq('id', id).maybeSingle();
  if (error) fallo('leer el lugar', error);
  return data ? aLugar(data as FilaLugar) : null;
}

/** Los lugares de unas ganas: el catálogo trae los aprobados; uno en revisión (de quien organiza) se pide aparte. */
export async function lugaresDeEventos(eventos: { lugarId: string | null }[]): Promise<Map<string, Lugar>> {
  const catalogo = new Map((await lugaresActivos()).map((l) => [l.id, l]));
  const faltan = [...new Set(eventos.map((e) => e.lugarId).filter((id): id is string => !!id && !catalogo.has(id)))];
  const extra = await Promise.all(faltan.map(obtenerLugar));
  for (const l of extra) if (l) catalogo.set(l.id, l);
  return catalogo;
}

/** ¿Quien está conectado es admin de DORA? La base responde solo sí o no. */
export async function soyAdmin(): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('es_admin');
  if (error) return false;
  return data === true;
}

/**
 * Para el panel de admin: todos, también los apagados (la base solo se los da a un admin),
 * de a TAMANO_PAGINA, el más nuevo primero; `desde` = dónde quedó la página anterior.
 */
export async function paginaDeLugares(desde: Cursor | null = null): Promise<Pagina<LugarConEstado>> {
  const supabase = await crearClienteServidor();
  let consulta = supabase.from('lugares').select(`${CAMPOS_LUGAR}, creado`)
    .order('creado', { ascending: false }).order('id', { ascending: false })
    .limit(TAMANO_PAGINA + 1);
  if (desde) consulta = consulta.or(despuesDe(desde));
  const { data, error } = await consulta;
  if (error) fallo('leer los lugares', error);
  const { filas, siguiente } = cortarPagina(data as (FilaLugar & { creado: string })[]);
  return { filas: filas.map(aLugar), siguiente };
}

/** Agrega un lugar (ya validado con dominio/). */
export async function agregarLugar(d: DatosLugar): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('lugares').insert({
    nombre: d.nombre, tipo: d.tipo, direccion: d.direccion, zona: d.zona, se_consume: d.seConsume,
  });
  if (error) fallo('agregar el lugar', error);
}

/** Apagar un lugar lo saca del catálogo para quien arma un encuentro; los encuentros ya armados no cambian. */
export async function cambiarActivoLugar(id: string, activo: boolean): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('lugares').update({ activo }).eq('id', id);
  if (error) fallo('cambiar el lugar', error);
}

/** Marcar o quitar "Techado": decide si el lugar se ofrece como plan B "Si llueve". La base deja solo a admins. */
export async function cambiarTechadoLugar(id: string, techado: boolean): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('lugares').update({ techado }).eq('id', id);
  if (error) fallo('cambiar el techo del lugar', error);
}

const AVISO_DE_LA_BASE = 'P0001';

/**
 * Propone un lugar del mapa (ya revisado con dominio/). Si ya estaba, devuelve el mismo.
 * Si la base dice que no (tipo no público, rechazado, tope), devuelve su mensaje para la persona.
 */
export async function proponerLugar(l: LugarDelMapa): Promise<{ id: string } | { error: string }> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('proponer_lugar', {
    p_osm_id: l.osmId, p_nombre: l.nombre, p_tipo_osm: l.tipoOsm, p_direccion: l.direccion, p_zona: l.zona,
    p_latitud: l.latitud, p_longitud: l.longitud,
  });
  if (error) return { error: error.code === AVISO_DE_LA_BASE ? error.message : 'No se pudo guardar ese lugar. Probá otra vez.' };
  return { id: data as string };
}
