/**
 * VOY EN CAMINO (acceso a datos): avisar con un toque y leer el resumen. La base revisa quién
 * puede avisar y cuándo (avisar_en_camino), y solo le da nombres a quien organiza (resumen_en_camino).
 */
import 'server-only';
import { esEstadoEnCamino, type EstadoEnCamino, type FilaEnCamino } from '@/dominio/en-camino';
import { crearClienteServidor } from './supabase/servidor';

/** Guarda mi último toque. Devuelve el mensaje para la persona si la base no lo deja. */
export async function avisarEnCamino(eventoId: string, estado: EstadoEnCamino): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('avisar_en_camino', { p_evento: eventoId, p_estado: estado });
  return error ? 'No pudimos avisar. Los avisos se abren 2 h antes, para quien confirmó. Probá otra vez.' : null;
}

/** Cantidades por estado (y nombres con inicial, solo si organizo). */
export async function resumenEnCaminoDe(eventoId: string): Promise<FilaEnCamino[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('resumen_en_camino', { p_evento: eventoId });
  if (error) return [];
  type F = { estado: string; cantidad: number; nombres: string[] | null };
  return ((data ?? []) as F[]).flatMap((f) => (esEstadoEnCamino(f.estado) ? [{ estado: f.estado, cantidad: f.cantidad, nombres: f.nombres }] : []));
}

/** Mi último toque en este encuentro (la base solo me deja leer el mío). */
export async function miAvisoEnCamino(eventoId: string, perfilId: string): Promise<EstadoEnCamino | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('en_camino').select('estado').eq('evento_id', eventoId).eq('perfil_id', perfilId).maybeSingle();
  const estado = (data as { estado: string } | null)?.estado;
  return esEstadoEnCamino(estado) ? estado : null;
}
