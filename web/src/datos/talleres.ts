/**
 * GANAS DEL TALLER (acceso a datos): lo que la página pública /taller/CODIGO puede saber de un taller
 * (su nombre y sus ganas) y el id que hace falta para anotar que alguien llegó por él.
 * La tabla de talleres solo la lee un admin; aquí se pasa por las funciones de la base.
 * Para el proyector (/taller/CODIGO/pantalla): solo números y el título de sus ganas (pantalla_taller), nunca personas.
 * Para el panel de admin (/admin/talleres y el Cuaderno): la lista, crear, apagar y los conteos por taller.
 */
import 'server-only';
import type { ConteosDeOrigen } from '@/dominio/origen';
import type { PantallaDelTaller } from '@/dominio/pantalla-taller';
import { codigoDeTallerValido, type DatosTaller } from '@/dominio/talleres';
import { crearClienteServidor } from './supabase/servidor';
import { leerConfigSupabase } from './supabase/config';

export type TallerPublico = { nombre: string; eventoId: string };

/** El taller activo de ese código con sus ganas abiertas; null si no hay; 'error' si la base no responde. */
export async function tallerPorCodigo(codigo: string): Promise<TallerPublico | null | 'error'> {
  if (!codigoDeTallerValido(codigo)) return null;
  if (!leerConfigSupabase()) return 'error';
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('taller_por_codigo', { p_codigo: codigo });
  if (error) return 'error';
  const fila = (data as { nombre: string; evento_id: string }[] | null)?.[0];
  return fila ? { nombre: fila.nombre, eventoId: fila.evento_id } : null;
}

type FilaPantalla = { nombre: string; entrados: number | null; titulo: string; inicia_en: string; faltan: number | null; se_armo: boolean };

/** Lo que se proyecta de ese taller; null si no está activo (o el código no existe); 'error' si la base no responde. */
export async function pantallaDelTaller(codigo: string): Promise<PantallaDelTaller | null | 'error'> {
  if (!codigoDeTallerValido(codigo)) return null;
  if (!leerConfigSupabase()) return 'error';
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('pantalla_taller', { p_codigo: codigo });
  if (error) return 'error';
  const f = (data as FilaPantalla[] | null)?.[0];
  return f ? { nombre: f.nombre, entrados: f.entrados, titulo: f.titulo, iniciaEn: f.inicia_en, faltan: f.faltan, seArmo: f.se_armo } : null;
}

/** El id del taller activo de ese código, para anotar el origen de un perfil nuevo; null si no hay. */
export async function tallerParaAnotar(codigo: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('taller_para_anotar', { p_codigo: codigo });
  return error ? null : (data as string | null);
}

export type TallerDeAdmin = { id: string; nombre: string; codigo: string; activo: boolean; ganas: string };
export type GanasParaTaller = { id: string; titulo: string; iniciaEn: string };

/** Todos los talleres, el más nuevo primero, con el título de sus ganas. Solo un admin los lee (RLS). */
export async function talleresDeAdmin(): Promise<TallerDeAdmin[] | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('talleres')
    .select('id, nombre, codigo, activo, eventos(titulo)').order('creado', { ascending: false }).limit(50);
  if (error) return null;
  return (data as unknown as { id: string; nombre: string; codigo: string; activo: boolean; eventos: { titulo: string } | null }[])
    .map((t) => ({ id: t.id, nombre: t.nombre, codigo: t.codigo, activo: t.activo, ganas: t.eventos?.titulo ?? 'Ganas borradas' }));
}

/** Las ganas a las que puede llevar un taller: el mismo filtro que taller_por_codigo (aprobadas, de adultos, por venir). */
export async function ganasParaTaller(): Promise<GanasParaTaller[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('eventos').select('id, titulo, inicia_en')
    .eq('cancelado', false).in('revision', ['no_requiere', 'aprobada']).neq('publico', 'estudiantes')
    .gt('inicia_en', new Date().toISOString()).order('inicia_en').limit(40);
  if (error) return [];
  return data.map((e) => ({ id: e.id, titulo: e.titulo, iniciaEn: e.inicia_en }));
}

const CODIGO_REPETIDO = '23505';

/** Crea el taller (ya validado en dominio/). 'repetido' si ese código ya lo tiene otro taller. */
export async function crearTaller(d: DatosTaller): Promise<'ok' | 'repetido' | 'error'> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('talleres').insert({ nombre: d.nombre, codigo: d.codigo, evento_id: d.eventoId });
  if (!error) return 'ok';
  return error.code === CODIGO_REPETIDO ? 'repetido' : 'error';
}

/** Apagar un taller: su enlace deja de llevar a las ganas y deja de anotar el origen. */
export async function cambiarActivoTaller(id: string, activo: boolean): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('talleres').update({ activo }).eq('id', id);
  return !error;
}

export type ConteosDeTaller = ConteosDeOrigen & { tallerId: string; nombre: string };

/** Por taller, cuántas llegaron por su enlace y hasta dónde siguieron (llegaron_por_taller, solo admin); null si falla. */
export async function conteosPorTaller(): Promise<ConteosDeTaller[] | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('llegaron_por_taller');
  if (error) return null;
  return (data as { taller_id: string; nombre: string; perfiles: number; se_sumaron: number; llegaron: number }[])
    .map((f) => ({ tallerId: f.taller_id, nombre: f.nombre, perfiles: f.perfiles, seSumaron: f.se_sumaron, llegaron: f.llegaron }));
}
