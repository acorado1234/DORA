/**
 * RECUERDOS (acceso a datos): las fotos de unas ganas que ya pasaron. Leer con enlaces firmados
 * de corta vida, subir (archivo al bucket privado + su fila) y reportar. Quién sube y quién ve
 * lo decide la base (migración 20261103010000_recuerdos.sql); aquí solo se pide y se traduce.
 */
import 'server-only';
import { rutaDeRecuerdo } from '@/dominio/recuerdos';
import { crearClienteServidor } from './supabase/servidor';

const BUCKET = 'recuerdos';
/** Los enlaces de las fotos duran 10 minutos: alcanza para verlas y no sirven para pasarlas a otros. */
const SEGUNDOS_DEL_ENLACE = 600;

export type Recuerdo = { id: string; perfilId: string; url: string; oculta: boolean };
export type TipoDeFoto = 'image/jpeg' | 'image/webp';

/** Las fotos que la base me deja ver, de la más vieja a la más nueva, cada una con su enlace firmado. */
export async function recuerdosDe(eventoId: string): Promise<Recuerdo[]> {
  const supabase = await crearClienteServidor();
  const { data: filas, error } = await supabase
    .from('recuerdos').select('id, perfil_id, ruta, oculta').eq('evento_id', eventoId).order('creado').limit(60);
  if (error) throw new Error(`No se pudieron leer las fotos: ${error.message}`);
  if (!filas || filas.length === 0) return [];
  const { data: enlaces } = await supabase.storage.from(BUCKET).createSignedUrls(filas.map((f) => f.ruta), SEGUNDOS_DEL_ENLACE);
  const urlDe = new Map((enlaces ?? []).filter((e) => e.signedUrl).map((e) => [e.path, e.signedUrl]));
  return filas
    .filter((f) => urlDe.has(f.ruta))
    .map((f) => ({ id: f.id, perfilId: f.perfil_id, url: urlDe.get(f.ruta)!, oculta: f.oculta }));
}

/** Sube la foto ya comprimida y la anota. Si la base no deja anotarla, el archivo se quita para no dejar nada suelto. */
export async function subirRecuerdo(eventoId: string, perfilId: string, foto: Blob, tipo: TipoDeFoto): Promise<void> {
  const supabase = await crearClienteServidor();
  const ruta = rutaDeRecuerdo(eventoId, perfilId, crypto.randomUUID(), tipo);
  const { error: errorArchivo } = await supabase.storage.from(BUCKET).upload(ruta, foto, { contentType: tipo, upsert: false });
  if (errorArchivo) throw new Error(`No se pudo subir la foto: ${errorArchivo.message}`);
  const { error } = await supabase.from('recuerdos').insert({ evento_id: eventoId, ruta });
  if (error) {
    await supabase.storage.from(BUCKET).remove([ruta]);
    throw new Error(`No se pudo guardar la foto: ${error.message}`);
  }
}

export async function reportarRecuerdo(recuerdoId: string, motivo: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('reportes').insert({ objeto_tipo: 'recuerdo', objeto_id: recuerdoId, motivo });
  if (error) throw new Error(`No se pudo reportar: ${error.message}`);
}
