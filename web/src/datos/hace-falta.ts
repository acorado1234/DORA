/**
 * YO LO LLEVO (datos): qué hace falta en unas ganas y quién lo lleva. La base solo lo entrega a quien va,
 * a quien organiza y a un admin (tabla eventos_hace_falta, migración 20261209090000_yo_lo_llevo.sql).
 * Solo quien organiza pone o cambia la cosa; tomarla y soltarla pasa por las funciones de la base.
 */
import 'server-only';
import { unido, type Unido } from './eventos';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

export type HaceFalta = { cosa: string; llevaId: string | null; llevaNombre: string | null };

/** Lo que hace falta en estas ganas, o null si no piden nada (o si quien mira no va). */
export async function haceFaltaDe(eventoId: string): Promise<HaceFalta | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('eventos_hace_falta').select('cosa, lleva_id, perfiles!lleva_id(nombre)')
    .eq('evento_id', eventoId).maybeSingle();
  if (error) fallo('leer qué hace falta', error);
  if (!data) return null;
  const f = data as { cosa: string; lleva_id: string | null; perfiles: Unido<{ nombre: string }> };
  return { cosa: f.cosa, llevaId: f.lleva_id, llevaNombre: unido(f.perfiles)?.nombre ?? null };
}

/** Quien organiza pone, cambia (y así la suelta) o quita la cosa. null = ya no hace falta nada. */
export async function guardarLoQueHaceFalta(eventoId: string, cosa: string | null): Promise<void> {
  const supabase = await crearClienteServidor();
  if (!cosa) {
    const { error } = await supabase.from('eventos_hace_falta').delete().eq('evento_id', eventoId);
    if (error) fallo('quitar lo que hace falta', error);
    return;
  }
  const { data, error } = await supabase.from('eventos_hace_falta').update({ cosa }).eq('evento_id', eventoId).select('evento_id');
  if (error) fallo('guardar lo que hace falta', error);
  if ((data as unknown[]).length > 0) return;
  const { error: e2 } = await supabase.from('eventos_hace_falta').insert({ evento_id: eventoId, cosa });
  if (e2) fallo('guardar lo que hace falta', e2);
}

/** "Yo lo llevo". Devuelve el mensaje amable de la base si no se pudo (ya lo lleva alguien, no vas…). */
export async function llevarLoQueHaceFalta(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('llevar_lo_que_hace_falta', { p_evento: eventoId });
  return error ? error.message : null;
}

/** "Ya no lo llevo": queda libre para otra persona. */
export async function soltarLoQueHaceFalta(eventoId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('soltar_lo_que_hace_falta', { p_evento: eventoId });
  if (error) fallo('soltar lo que llevabas', error);
}
