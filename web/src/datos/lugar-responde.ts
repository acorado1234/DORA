/**
 * EL LUGAR RESPONDE (acceso a datos, s25-2): crear el enlace de un encuentro para el lugar (crear_aviso_lugar: la base
 * arma el código y guarda solo su hash), lo único que ve sin cuenta quien lo abre (ver_aviso_lugar), su única
 * respuesta (responder_aviso_lugar) y lo que respondió el lugar, para quien organiza y quienes van (RLS de aviso_lugar).
 * Si la base falla al leer el enlace, lanza (se ve "Esto no cargó"): null es solo "este enlace ya no sirve".
 */
import 'server-only';
import { esCodigoDelLugar, esRespuestaDelLugar, type RespuestaDelLugar } from '@/dominio/lugar-responde';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

/** El código nuevo para este encuentro (deja sin uso el anterior). null si la base no lo deja (no organiza, ya respondió…). */
export async function crearAvisoLugar(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('crear_aviso_lugar', { p_evento: eventoId });
  return !error && typeof data === 'string' && esCodigoDelLugar(data) ? data : null;
}

export type AvisoDelLugar = { lugar: string; iniciaEn: Date; apuntados: number; respuesta: RespuestaDelLugar | null };
type FilaAviso = { lugar: string; inicia_en: string; apuntados: number; respuesta: string | null };

/** Lo que ve el lugar: nombre, cuándo, cuántos van y si ya respondió. Nunca personas. */
export async function verAvisoLugar(codigo: string): Promise<AvisoDelLugar | null> {
  if (!esCodigoDelLugar(codigo)) return null;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('ver_aviso_lugar', { p_codigo: codigo });
  if (error) fallo('leer el aviso al lugar', error);
  const fila = (data as FilaAviso[] | null)?.[0];
  if (!fila) return null;
  return {
    lugar: fila.lugar, iniciaEn: new Date(fila.inicia_en), apuntados: fila.apuntados,
    respuesta: esRespuestaDelLugar(fila.respuesta) ? fila.respuesta : null,
  };
}

/** La única respuesta del lugar. Devuelve el mensaje de la base si no la deja (ya respondió, venció, es quien organiza). */
export async function responderAvisoLugar(codigo: string, respuesta: RespuestaDelLugar): Promise<string | null> {
  if (!esCodigoDelLugar(codigo)) return 'Este enlace ya no sirve.';
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('responder_aviso_lugar', { p_codigo: codigo, p_respuesta: respuesta });
  if (!error) return null;
  const conocido = ['Este enlace ya no sirve.', 'Este enlace es para el lugar.', 'El lugar ya respondió.'].find((m) => error.message.includes(m));
  return conocido ?? 'No se pudo guardar. Probá otra vez en un momento.';
}

/** Lo que respondió el lugar de este encuentro (la base solo lo deja ver a quien organiza, a quienes van y a admins). */
export async function respuestaDelLugar(eventoId: string): Promise<RespuestaDelLugar | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('aviso_lugar').select('respuesta').eq('evento_id', eventoId).maybeSingle();
  return esRespuestaDelLugar(data?.respuesta) ? data.respuesta : null;
}

/**
 * ¿Quien abre el enlace es quien organiza ese encuentro? La página no conoce el encuentro (el código no lo dice),
 * así que busca entre los avisos que esta persona puede ver uno de un encuentro suyo a la misma hora.
 */
export async function organizoEsteAviso(perfilId: string, aviso: AvisoDelLugar): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('eventos').select('id').eq('organizador_id', perfilId).eq('inicia_en', aviso.iniciaEn.toISOString());
  const mios = (data ?? []).map((e) => e.id as string);
  if (mios.length === 0) return false;
  const { count } = await supabase.from('aviso_lugar').select('evento_id', { count: 'exact', head: true }).in('evento_id', mios);
  return (count ?? 0) > 0;
}
