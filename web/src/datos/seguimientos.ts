/**
 * SEGUIMIENTOS (acceso a datos): "Seguí mi encuentro" (s66-1/s66-2). Crear el enlace de quien tiene sesión
 * (crear_seguimiento: la base arma el código y guarda solo su hash), saber si tengo uno vigente, dejar de
 * compartirlo, y lo único que ve sin cuenta quien abre el enlace (leer_seguimiento).
 * Si la base falla al leer el enlace, lanza (se ve "Esto no cargó"): null es solo "ya no está activo".
 */
import 'server-only';
import { esCodigoDeSeguimiento, leerEstadoDeSeguimiento, type EstadoDeSeguimiento } from '@/dominio/seguimiento';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

/** Crea mi enlace para este encuentro (revoca el anterior). null si la base no lo deja (p. ej. una cuenta de estudiante). */
export async function crearSeguimiento(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('crear_seguimiento', { p_evento: eventoId });
  return !error && typeof data === 'string' && esCodigoDeSeguimiento(data) ? data : null;
}

/** ¿Tengo un enlace vigente para este encuentro? (La base solo me deja leer los míos.) */
export async function tengoSeguimientoVigente(eventoId: string, perfilId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { count } = await supabase.from('seguimientos').select('evento_id', { count: 'exact', head: true })
    .eq('evento_id', eventoId).eq('perfil_id', perfilId).eq('revocado', false).gt('expira_en', new Date().toISOString());
  return (count ?? 0) > 0;
}

/** "Dejar de compartir": revoca mi enlace de este encuentro. Devuelve el mensaje si la base no lo deja. */
export async function dejarDeCompartir(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('seguimientos').update({ revocado: true }).eq('evento_id', eventoId).eq('revocado', false);
  return error ? 'No pudimos dejar de compartirlo. Probá otra vez.' : null;
}

export type Seguimiento = {
  nombre: string; titulo: string; lugar: string; direccion: string | null;
  iniciaEn: Date; terminaEn: Date; estado: EstadoDeSeguimiento; hora: Date | null;
};

type FilaSeguimiento = {
  nombre: string; titulo: string; lugar: string; direccion: string | null;
  inicia_en: string; termina_en: string; estado: string; hora: string | null;
};

/** Lo que ve quien abre el enlace. null = inventado, revocado o vencido (la base no da nada). */
export async function leerSeguimiento(codigo: string): Promise<Seguimiento | null> {
  if (!esCodigoDeSeguimiento(codigo)) return null;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('leer_seguimiento', { p_codigo: codigo });
  if (error) fallo('leer el seguimiento', error);
  const fila = (data as FilaSeguimiento[] | null)?.[0];
  const estado = fila ? leerEstadoDeSeguimiento(fila.estado) : null;
  if (!fila || !estado) return null;
  return {
    nombre: fila.nombre, titulo: fila.titulo, lugar: fila.lugar, direccion: fila.direccion,
    iniciaEn: new Date(fila.inicia_en), terminaEn: new Date(fila.termina_en), estado, hora: fila.hora ? new Date(fila.hora) : null,
  };
}
