/**
 * CUENTA (acceso a datos, s45-2): el resumen de lo que cambia al borrar tu cuenta y el borrado.
 * Primero quita tus archivos (fotos de perfil, de salidas, recuerdos y fotos de publicaciones),
 * que la base no borra sola, y después llama a borrar_mi_cuenta() (s45-1), que solo actúa sobre vos.
 * Si algún archivo no se pudo quitar, lanza y la cuenta sigue: sin cuenta, nadie podría encontrarlo ni borrarlo.
 * Repetirlo no hace daño: lo que ya se quitó no vuelve a fallar.
 */
import 'server-only';
import type { ResumenDeCuenta } from '@/dominio/cuenta';
import { fallo } from './fallo';
import { mandarAvisosDespues } from './mandar-avisos';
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

/** Lo más que la base entrega de una vez y lo más que Storage quita de una vez. */
const POR_LOTE = 1000;

type PaginaDeRutas = PromiseLike<{ data: { ruta: string }[] | null; error: { message: string } | null }>;

/** Todas las rutas de una tabla de fotos, lote por lote hasta que no quede ninguna. */
async function todasLasRutas(pedir: (desde: number, hasta: number) => PaginaDeRutas): Promise<string[]> {
  const rutas: string[] = [];
  for (;;) {
    const { data, error } = await pedir(rutas.length, rutas.length + POR_LOTE - 1);
    if (error) fallo('leer tus fotos', error);
    if (!data?.length) return rutas;
    rutas.push(...data.map((f) => f.ruta));
  }
}

/** Quita estos archivos de una carpeta, lote por lote. */
async function quitarArchivos(supabase: Cliente, carpeta: string, rutas: string[]): Promise<void> {
  for (let i = 0; i < rutas.length; i += POR_LOTE) {
    const { error } = await supabase.storage.from(carpeta).remove(rutas.slice(i, i + POR_LOTE));
    if (error) fallo('quitar tus fotos', error);
  }
}

/** Quita tus archivos de cada carpeta. Cada carpeta solo deja quitar los tuyos (políticas de Storage). */
async function quitarMisArchivos(supabase: Cliente, perfilId: string): Promise<void> {
  const [perfiles, salidas, recuerdos, comunidades] = await Promise.all([
    todasLasRutas((desde, hasta) => supabase.from('perfil_fotos').select('ruta').eq('perfil_id', perfilId).order('ruta').range(desde, hasta)),
    todasLasRutas((desde, hasta) => supabase.from('salida_fotos').select('ruta').eq('perfil_id', perfilId).order('ruta').range(desde, hasta)),
    todasLasRutas((desde, hasta) => supabase.from('recuerdos').select('ruta').eq('perfil_id', perfilId).order('ruta').range(desde, hasta)),
    todasLasRutas((desde, hasta) => supabase.from('publicacion_fotos').select('ruta').eq('autor_id', perfilId).order('ruta').range(desde, hasta)),
  ]);
  const porCarpeta = Object.entries({ perfiles, salidas, recuerdos, comunidades });
  await Promise.all(porCarpeta.map(([carpeta, rutas]) => quitarArchivos(supabase, carpeta, rutas)));
}

/** Borra tu cuenta para siempre y cierra la sesión en este teléfono. A quienes iban a tus ganas se les avisa que se cancelaron. */
export async function borrarMiCuenta(perfilId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  await quitarMisArchivos(supabase, perfilId);
  const { error } = await supabase.rpc('borrar_mi_cuenta');
  if (error) fallo('borrar tu cuenta', error);
  mandarAvisosDespues();
  await supabase.auth.signOut({ scope: 'local' });
}
