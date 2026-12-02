/**
 * ME QUIERO IR (acceso a datos): guardar "Me voy, todo bien" y saber si (y a qué hora) yo ya me fui. La base revisa quién
 * puede irse y cuándo (salir_temprano) y solo deja leer la salida propia (o al equipo): nunca a quien organiza.
 */
import 'server-only';
import { crearClienteServidor } from './supabase/servidor';

/** Guarda mi salida temprana. Devuelve el mensaje para la persona si la base no la deja. */
export async function salirTemprano(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('salir_temprano', { p_evento: eventoId });
  return error ? 'No pudimos guardarlo. Igual te podés ir: esto se abre 30 min antes y se cierra cuando el encuentro termina.' : null;
}

/** ¿A qué hora avisé que me fui de este encuentro? null si no me fui (la base solo me deja leer la mía). */
export async function cuandoMeFuiTemprano(eventoId: string, perfilId: string): Promise<Date | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('salidas_tempranas').select('creada').eq('evento_id', eventoId).eq('perfil_id', perfilId).maybeSingle();
  return data ? new Date((data as { creada: string }).creada) : null;
}

/** De estos encuentros, a qué hora me fui temprano de cada uno (solo los míos). */
export async function misSalidasTempranas(perfilId: string, eventoIds: string[]): Promise<Map<string, Date>> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('salidas_tempranas').select('evento_id, creada').eq('perfil_id', perfilId).in('evento_id', eventoIds);
  return new Map(((data ?? []) as { evento_id: string; creada: string }[]).map((f) => [f.evento_id, new Date(f.creada)]));
}
