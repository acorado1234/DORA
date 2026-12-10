/**
 * RITMO (acceso a datos): "Todos los jueves" en la base. Lee el ritmo de unas ganas
 * (eventos.ritmo y ritmo_saltadas) y lo cambia solo por las funciones de la base:
 * poner_ritmo ("Hacerlo cada semana" o retomarlo), saltar_semana_ritmo ("Esta semana no")
 * y pausar_ritmo. Las reglas (quién, cuándo, la próxima fecha) viven en dominio/ritmo.ts;
 * la base las vuelve a revisar.
 */
import 'server-only';
import type { EstadoRitmo } from '@/dominio/ritmo';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

export type Ritmo = { estado: EstadoRitmo; saltadas: number };

/** El ritmo de unas ganas, o null si no tienen. */
export async function ritmoDe(eventoId: string): Promise<Ritmo | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('eventos').select('ritmo, ritmo_saltadas').eq('id', eventoId).maybeSingle();
  if (error) fallo('leer el ritmo', error);
  const fila = data as { ritmo: EstadoRitmo | null; ritmo_saltadas: number } | null;
  return fila?.ritmo ? { estado: fila.ritmo, saltadas: fila.ritmo_saltadas } : null;
}

/** Llama una función del ritmo; devuelve el motivo si la base dijo que no. */
async function cambiarRitmo(funcion: 'poner_ritmo' | 'saltar_semana_ritmo' | 'pausar_ritmo', eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc(funcion, { p_evento: eventoId });
  return error ? error.message : null;
}

/** "Hacerlo cada semana" (o retomarlo si estaba pausado). */
export const ponerRitmo = (eventoId: string) => cambiarRitmo('poner_ritmo', eventoId);
/** "Esta semana no": salta una semana sin borrar el ritmo. */
export const saltarSemanaDelRitmo = (eventoId: string) => cambiarRitmo('saltar_semana_ritmo', eventoId);
/** Pausar el ritmo cuando quien organiza lo pide. */
export const pausarRitmo = (eventoId: string) => cambiarRitmo('pausar_ritmo', eventoId);
