/**
 * CANCELAR UNAS GANAS (acceso a datos): cancelarlas y leer por qué se cancelaron. La base revisa quién puede y
 * hasta cuándo (cancelar_ganas), deja el aviso a cada persona que iba y solo a ellas les cuenta el motivo.
 */
import 'server-only';
import { esMotivoDeCancelacion, type MotivoDeCancelacion } from '@/dominio/cancelar';
import { mandarAvisosDespues } from './mandar-avisos';
import { crearClienteServidor } from './supabase/servidor';

/** Lo que la base contesta con `raise exception`: ya viene escrito para la persona. */
const MENSAJE_PARA_LA_PERSONA = 'P0001';

/** Cancela y les avisa a quienes iban. Devuelve el mensaje para la persona si no se pudo. */
export async function cancelarGanas(eventoId: string, motivo: MotivoDeCancelacion): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('cancelar_ganas', { p_evento: eventoId, p_motivo: motivo });
  if (error) return error.code === MENSAJE_PARA_LA_PERSONA ? error.message : 'No se pudo cancelar. Probá otra vez.';
  mandarAvisosDespues();
  return null;
}

/** Por qué se cancelaron. null si no hay motivo que contar (cuenta borrada) o si no cargó: que se canceló se dice igual. */
export async function motivoDeCancelacion(eventoId: string): Promise<MotivoDeCancelacion | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('cancelaciones').select('motivo').eq('evento_id', eventoId).maybeSingle();
  const motivo = (data as { motivo: string } | null)?.motivo;
  return esMotivoDeCancelacion(motivo) ? motivo : null;
}
