/**
 * ME QUIERO IR (acceso a datos): guardar "Me voy, todo bien" y saber si yo ya me fui. La base revisa quién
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

/** ¿Ya avisé que me fui de este encuentro? (la base solo me deja leer la mía). */
export async function meFuiTemprano(eventoId: string, perfilId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('salidas_tempranas').select('perfil_id').eq('evento_id', eventoId).eq('perfil_id', perfilId).maybeSingle();
  return data !== null;
}
