/**
 * EVENTOS (acceso a datos): leer, crear, inscribirse y salir, y el catálogo de lugares.
 * Las reglas de fuego las hace cumplir la base (mínimo de 5, lugar del catálogo, decisión
 * 24 h antes, revisión del primer presencial, tardíos). Aquí solo se pide y se traduce.
 */
import 'server-only';
import { limpiarEnlace } from '@/dominio/enlaces';
import { aFechaGuatemala, decisionPara, type DatosEvento, type Modalidad } from '@/dominio/eventos';
import { crearClienteServidor } from './supabase/servidor';

export type Revision = 'no_requiere' | 'pendiente' | 'aprobada' | 'rechazada';

export type Evento = {
  id: string;
  comunidadId: string | null;
  organizadorId: string;
  titulo: string;
  descripcion: string | null;
  modalidad: Modalidad;
  detalleLugar: string | null;
  lugarId: string | null;
  iniciaEn: Date;
  duracionMin: number;
  cierraEn: Date;
  minimo: number;
  maximo: number | null;
  cancelado: boolean;
  inscritos: number;
  revision: Revision;
};

export type Lugar = { id: string; nombre: string; tipo: string; direccion: string; zona: string | null; seConsume: boolean };
export type Asistente = { perfilId: string; nombre: string };

const CAMPOS = 'id, comunidad_id, organizador_id, titulo, descripcion, modalidad, lugar, lugar_id, inicia_en, duracion_min, cierra_en, minimo, maximo, cancelado, inscritos, revision';

type Fila = {
  id: string; comunidad_id: string | null; organizador_id: string; titulo: string; descripcion: string | null;
  modalidad: Modalidad; lugar: string | null; lugar_id: string | null; inicia_en: string; duracion_min: number;
  cierra_en: string; minimo: number; maximo: number | null; cancelado: boolean; inscritos: number; revision: Revision;
};

function aEvento(f: Fila): Evento {
  return {
    id: f.id, comunidadId: f.comunidad_id, organizadorId: f.organizador_id, titulo: f.titulo, descripcion: f.descripcion,
    modalidad: f.modalidad, detalleLugar: f.lugar, lugarId: f.lugar_id, iniciaEn: new Date(f.inicia_en),
    duracionMin: f.duracion_min, cierraEn: new Date(f.cierra_en), minimo: f.minimo, maximo: f.maximo,
    cancelado: f.cancelado, inscritos: f.inscritos, revision: f.revision,
  };
}

function fallo(que: string, error: { message: string }): never {
  throw new Error(`No se pudo ${que}: ${error.message}`);
}

/** Los próximos eventos de una comunidad (y los que terminaron hace poco), del más cercano al más lejano. */
export async function eventosDeComunidad(comunidadId: string, limite = 20): Promise<Evento[]> {
  const supabase = await crearClienteServidor();
  const desde = new Date(Date.now() - 6 * 3_600_000).toISOString();
  const { data, error } = await supabase
    .from('eventos_resumen').select(CAMPOS)
    .eq('comunidad_id', comunidadId).eq('cancelado', false).gte('inicia_en', desde)
    .order('inicia_en', { ascending: true }).limit(limite);
  if (error) fallo('leer los eventos', error);
  return (data as Fila[]).map(aEvento);
}

export async function obtenerEvento(id: string): Promise<Evento | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('eventos_resumen').select(CAMPOS).eq('id', id).maybeSingle();
  if (error) fallo('leer el evento', error);
  return data ? aEvento(data as Fila) : null;
}

/** Quiénes van, del primero en apuntarse al último. */
export async function asistentesDe(eventoId: string, limite = 60): Promise<Asistente[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('inscripciones').select('perfil_id, perfiles(nombre)')
    .eq('evento_id', eventoId).order('creada', { ascending: true }).limit(limite);
  if (error) fallo('leer quién va', error);
  type F = { perfil_id: string; perfiles: { nombre: string } | { nombre: string }[] | null };
  return (data as F[]).map((f) => {
    const p = Array.isArray(f.perfiles) ? f.perfiles[0] : f.perfiles;
    return { perfilId: f.perfil_id, nombre: p?.nombre ?? 'Alguien' };
  });
}

/** El enlace de un virtual: la base solo lo entrega a quien organiza y a inscritos cuando despegó. */
export async function enlaceDe(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('eventos_enlaces').select('url').eq('evento_id', eventoId).maybeSingle();
  return (data as { url: string } | null)?.url ?? null;
}

const CAMPOS_LUGAR = 'id, nombre, tipo, direccion, zona, se_consume';
type FilaLugar = { id: string; nombre: string; tipo: string; direccion: string; zona: string | null; se_consume: boolean };

function aLugar(l: FilaLugar): Lugar {
  return { id: l.id, nombre: l.nombre, tipo: l.tipo, direccion: l.direccion, zona: l.zona, seConsume: l.se_consume };
}

export async function lugaresActivos(): Promise<Lugar[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('lugares').select(CAMPOS_LUGAR).eq('activo', true).order('nombre');
  if (error) fallo('leer los lugares', error);
  return (data as FilaLugar[]).map(aLugar);
}

export async function obtenerLugar(id: string): Promise<Lugar | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('lugares').select(CAMPOS_LUGAR).eq('id', id).maybeSingle();
  if (error) fallo('leer el lugar', error);
  return data ? aLugar(data as FilaLugar) : null;
}

/** ¿Ya le aprobaron un presencial? Si no, su próximo presencial pide propósito y espera revisión. */
export async function tienePresencialAprobado(perfilId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { count, error } = await supabase
    .from('eventos').select('id', { count: 'exact', head: true })
    .eq('organizador_id', perfilId).eq('modalidad', 'presencial').eq('revision', 'aprobada');
  if (error) fallo('revisar tus eventos', error);
  return (count ?? 0) > 0;
}

/** Crea el evento (ya validado con dominio/) y devuelve su id. */
export async function crearEvento(comunidadId: string, d: DatosEvento): Promise<string> {
  const supabase = await crearClienteServidor();
  const modalidad = d.modalidad as Modalidad;
  const inicia = aFechaGuatemala(d.fecha, d.hora);
  if (!inicia) throw new Error('Fecha inválida.');
  const presencial = modalidad === 'presencial';
  const { data, error } = await supabase.from('eventos').insert({
    comunidad_id: comunidadId,
    titulo: d.titulo.replace(/\s+/g, ' ').trim(),
    descripcion: d.descripcion.trim() || null,
    modalidad,
    inicia_en: inicia.toISOString(),
    duracion_min: Number(d.duracionMin),
    cierra_en: decisionPara(modalidad, inicia).toISOString(),
    minimo: Number(d.minimo),
    maximo: d.maximo.trim() ? Number(d.maximo) : null,
    lugar_id: presencial ? d.lugarId : null,
    lugar: presencial ? d.detalleLugar.trim() || null : null,
    proposito: presencial ? d.proposito.trim() || null : null,
  }).select('id').single();
  if (error) fallo('crear el evento', error);
  const id = (data as { id: string }).id;

  const enlace = presencial ? null : limpiarEnlace(d.enlace);
  if (enlace) {
    const { error: e } = await supabase.from('eventos_enlaces').insert({ evento_id: id, url: enlace });
    if (e) fallo('guardar el enlace', e);
  }
  return id;
}

const CLAVE_REPETIDA = '23505';

/** Apunta a esta persona. Devuelve el mensaje de la base si no se pudo (cerró, sin cupo…). */
export async function inscribirme(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('inscripciones').insert({ evento_id: eventoId });
  if (!error || error.code === CLAVE_REPETIDA) return null;
  return error.message;
}

export async function cancelarInscripcion(eventoId: string, perfilId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('inscripciones').delete().eq('evento_id', eventoId).eq('perfil_id', perfilId);
  if (error) fallo('cancelar tu lugar', error);
}
