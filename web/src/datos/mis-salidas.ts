/**
 * MIS SALIDAS (acceso a datos): crear una salida, subirle fotos (ya preparadas en el teléfono, sin EXIF
 * ni GPS) y leer las propias con la portada en enlace firmado. Quién crea y quién ve lo decide la base
 * (migración 20261202090000_mis_salidas.sql); aquí solo se pide y se traduce.
 * Ojo: datos/salidas.ts es otra cosa ("Me quiero ir").
 */
import 'server-only';
import type { TipoDeFoto } from '@/dominio/recuerdos';
import { rutaDeFotoDeSalida } from '@/dominio/salidas';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

const BUCKET = 'salidas';
/** Los enlaces de las fotos duran 10 minutos: alcanza para verlas y no sirven para pasarlas a otros. */
const SEGUNDOS_DEL_ENLACE = 600;
/** Cuántas salidas se muestran en el perfil por ahora ("Ver más" llega con s26-2b). */
const SALIDAS_EN_PERFIL = 12;

export type MiSalida = { id: string; titulo: string; fecha: string | null; fotos: number; portada: string | null };

/** Crea la salida (de la persona con sesión: la base pone el perfil) y devuelve su id. */
export async function crearSalida(titulo: string, fecha: string | null): Promise<string> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('salidas').insert({ titulo, fecha }).select('id').single();
  if (error || !data) fallo('guardar la salida', error ?? { message: 'sin respuesta' });
  return data.id;
}

/** Sube una foto a una salida propia y la anota. Si la base no deja anotarla, el archivo se quita. */
export async function subirFotoDeSalida(perfilId: string, salidaId: string, foto: Blob, tipo: TipoDeFoto, orden: number): Promise<void> {
  const supabase = await crearClienteServidor();
  const ruta = rutaDeFotoDeSalida(perfilId, salidaId, crypto.randomUUID(), tipo);
  const { error: errorArchivo } = await supabase.storage.from(BUCKET).upload(ruta, foto, { contentType: tipo, upsert: false });
  if (errorArchivo) fallo('subir la foto', errorArchivo);
  const { error } = await supabase.from('salida_fotos').insert({ salida_id: salidaId, ruta, orden });
  if (error) {
    await supabase.storage.from(BUCKET).remove([ruta]);
    fallo('guardar la foto', error);
  }
}

/** Las salidas de esta persona, de la más reciente a la más vieja (sin fecha al final), con su primera foto. */
export async function salidasDe(perfilId: string): Promise<MiSalida[]> {
  const supabase = await crearClienteServidor();
  const { data: filas, error } = await supabase
    .from('salidas').select('id, titulo, fecha, salida_fotos(ruta, orden)')
    .eq('perfil_id', perfilId)
    .order('fecha', { ascending: false, nullsFirst: false }).order('creado', { ascending: false })
    .limit(SALIDAS_EN_PERFIL);
  if (error) fallo('leer tus salidas', error);
  if (!filas || filas.length === 0) return [];
  const urlDe = await enlacesFirmados(filas.map((f) => primeraRuta(f.salida_fotos)).filter((r): r is string => r !== null));
  return filas.map((f) => {
    const ruta = primeraRuta(f.salida_fotos);
    return { id: f.id, titulo: f.titulo, fecha: f.fecha, fotos: f.salida_fotos.length, portada: (ruta && urlDe.get(ruta)) || null };
  });
}

/** La foto de portada: la de menor orden. */
function primeraRuta(fotos: { ruta: string; orden: number }[]): string | null {
  return fotos.reduce<{ ruta: string; orden: number } | null>((primera, f) => (!primera || f.orden < primera.orden ? f : primera), null)?.ruta ?? null;
}

async function enlacesFirmados(rutas: string[]): Promise<Map<string, string>> {
  if (rutas.length === 0) return new Map();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(rutas, SEGUNDOS_DEL_ENLACE);
  return new Map((data ?? []).flatMap((e) => (e.path && e.signedUrl ? [[e.path, e.signedUrl] as const] : [])));
}
