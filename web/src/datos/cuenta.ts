/**
 * CUENTA (acceso a datos, s45-2): el resumen de lo que cambia al borrar tu cuenta y el borrado.
 * Primero quita tus archivos (fotos de perfil, de salidas, recuerdos y fotos de publicaciones),
 * que la base no borra sola, y después llama a borrar_mi_cuenta() (s45-1), que solo actúa sobre vos.
 */
import 'server-only';
import type { ResumenDeCuenta } from '@/dominio/cuenta';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

type Cliente = Awaited<ReturnType<typeof crearClienteServidor>>;
type FilaInscripcion = { eventos: { inicia_en: string; cancelado: boolean; organizador_id: string } | null };

/** Cuántas ganas propias vienen, a cuántos encuentros vas y en cuántos ya estuviste. */
export async function resumenDeMiCuenta(perfilId: string): Promise<ResumenDeCuenta> {
  const supabase = await crearClienteServidor();
  const ahora = new Date().toISOString();
  const [ganas, inscripciones] = await Promise.all([
    supabase.from('eventos').select('id', { count: 'exact', head: true })
      .eq('organizador_id', perfilId).eq('cancelado', false).gt('inicia_en', ahora),
    supabase.from('inscripciones').select('evento_id, eventos(inicia_en, cancelado, organizador_id)').eq('perfil_id', perfilId),
  ]);
  if (ganas.error) fallo('contar tus ganas', ganas.error);
  if (inscripciones.error) fallo('contar tus encuentros', inscripciones.error);
  const filas = ((inscripciones.data ?? []) as unknown as FilaInscripcion[]).flatMap((f) => (f.eventos ? [f.eventos] : []));
  const ajenas = filas.filter((e) => e.organizador_id !== perfilId && !e.cancelado);
  return {
    ganasQueVienen: ganas.count ?? 0,
    encuentrosQueVienen: ajenas.filter((e) => e.inicia_en > ahora).length,
    encuentrosPasados: filas.filter((e) => !e.cancelado && e.inicia_en <= ahora).length,
  };
}

/** Las rutas de una tabla de fotos (vacío si no hay o no se pudo leer: borrar la cuenta no se frena por eso). */
async function rutas(consulta: PromiseLike<{ data: { ruta: string }[] | null }>): Promise<string[]> {
  const { data } = await consulta;
  return (data ?? []).map((f) => f.ruta);
}

/** Quita tus archivos de cada carpeta. Cada carpeta solo deja quitar los tuyos (políticas de Storage). */
async function quitarMisArchivos(supabase: Cliente, perfilId: string): Promise<void> {
  const [perfil, salidas, recuerdos, publicaciones] = await Promise.all([
    rutas(supabase.from('perfil_fotos').select('ruta').eq('perfil_id', perfilId)),
    rutas(supabase.from('salida_fotos').select('ruta, salidas!inner(perfil_id)').eq('salidas.perfil_id', perfilId)),
    rutas(supabase.from('recuerdos').select('ruta').eq('perfil_id', perfilId)),
    rutas(supabase.from('publicacion_fotos').select('ruta').eq('autor_id', perfilId)),
  ]);
  const porCarpeta: [string, string[]][] = [['perfiles', perfil], ['salidas', salidas], ['recuerdos', recuerdos], ['comunidades', publicaciones]];
  await Promise.all(porCarpeta.filter(([, lista]) => lista.length > 0).map(([carpeta, lista]) => supabase.storage.from(carpeta).remove(lista)));
}

/** Borra tu cuenta para siempre y cierra la sesión en este teléfono. */
export async function borrarMiCuenta(perfilId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  await quitarMisArchivos(supabase, perfilId);
  const { error } = await supabase.rpc('borrar_mi_cuenta');
  if (error) fallo('borrar tu cuenta', error);
  await supabase.auth.signOut({ scope: 'local' });
}
