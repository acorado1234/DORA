/**
 * GANAS DEL TALLER (acceso a datos): lo que la página pública /taller/CODIGO puede saber de un taller
 * (su nombre y sus ganas) y el id que hace falta para anotar que alguien llegó por él.
 * La tabla de talleres solo la lee un admin; aquí se pasa por las funciones de la base.
 */
import 'server-only';
import { codigoDeTallerValido } from '@/dominio/talleres';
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

/** El id del taller activo de ese código, para anotar el origen de un perfil nuevo; null si no hay. */
export async function tallerParaAnotar(codigo: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('taller_para_anotar', { p_codigo: codigo });
  return error ? null : (data as string | null);
}
