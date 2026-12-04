/**
 * MIS SALIDAS (acceso a datos): crear una salida, subirle fotos (ya preparadas en el teléfono, sin EXIF
 * ni GPS) y leer las propias con la portada en enlace firmado. Quién crea y quién ve lo decide la base
 * (migración 20261202090000_mis_salidas.sql); aquí solo se pide y se traduce.
 * Ojo: datos/salidas.ts es otra cosa ("Me quiero ir").
 */
import 'server-only';
import type { TipoDeFoto } from '@/dominio/recuerdos';
import { rutaDeFotoDeSalida, type LlegadaParaSalida } from '@/dominio/salidas';
import { unido, type Unido } from './eventos';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

const BUCKET = 'salidas';
/** Los enlaces de las fotos duran 10 minutos: alcanza para verlas y no sirven para pasarlas a otros. */
const SEGUNDOS_DEL_ENLACE = 600;

export type MiSalida = { id: string; titulo: string; fecha: string | null; fotos: number; portada: string | null; verificada: boolean };
export type SalidasDelPerfil = { salidas: MiSalida[]; hayMas: boolean };

/** Crea la salida (de la persona con sesión: la base pone el perfil) y devuelve su id. Si fue en DORA, va con su encuentro. */
export async function crearSalida(titulo: string, fecha: string | null, eventoId: string | null): Promise<string> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('salidas').insert({ titulo, fecha, evento_id: eventoId }).select('id').single();
  if (error || !data) fallo('guardar la salida', error ?? { message: 'sin respuesta' });
  return data.id;
}

/** Mis llegadas a unas ganas de DORA, para ligar una salida al encuentro de su día. Si no se pueden leer, ninguna (la salida igual se guarda). */
export async function misLlegadasParaSalidas(perfilId: string): Promise<LlegadaParaSalida[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('llegadas').select('evento_id, verificada, eventos(inicia_en, cancelado)').eq('perfil_id', perfilId);
  if (error || !data) return [];
  type Fila = { evento_id: string; verificada: boolean; eventos: Unido<{ inicia_en: string; cancelado: boolean }> };
  return (data as Fila[]).flatMap((f) => {
    const e = unido(f.eventos);
    return e ? [{ eventoId: f.evento_id, iniciaEn: new Date(e.inicia_en), verificada: f.verificada, cancelado: e.cancelado }] : [];
  });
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

/**
 * Las primeras `cuantas` salidas de esta persona, de la más reciente a la más vieja (sin fecha al final), con su
 * primera foto y la ✓ (la calcula la base). Pide una de más para saber si hay "Ver más".
 */
export async function salidasDe(perfilId: string, cuantas: number): Promise<SalidasDelPerfil> {
  const supabase = await crearClienteServidor();
  const { data: filas, error } = await supabase
    .from('salidas').select('id, titulo, fecha, evento_id, salida_fotos(ruta, orden)')
    .eq('perfil_id', perfilId)
    .order('fecha', { ascending: false, nullsFirst: false }).order('creado', { ascending: false })
    .limit(cuantas + 1);
  if (error) fallo('leer tus salidas', error);
  if (!filas || filas.length === 0) return { salidas: [], hayMas: false };
  const visibles = filas.slice(0, cuantas);
  const [urlDe, verificadas] = await Promise.all([
    enlacesFirmados(visibles.map((f) => primeraRuta(f.salida_fotos)).filter((r): r is string => r !== null)),
    salidasVerificadas(visibles.filter((f) => f.evento_id !== null).map((f) => f.id)),
  ]);
  const salidas = visibles.map((f) => {
    const ruta = primeraRuta(f.salida_fotos);
    return {
      id: f.id, titulo: f.titulo, fecha: f.fecha, fotos: f.salida_fotos.length,
      portada: (ruta && urlDe.get(ruta)) || null, verificada: verificadas.has(f.id),
    };
  });
  return { salidas, hayMas: filas.length > cuantas };
}

/** De las salidas que vienen de un encuentro de DORA, cuáles tienen llegada verificada (salida_verificada en la base). */
async function salidasVerificadas(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const supabase = await crearClienteServidor();
  const respuestas = await Promise.all(ids.map((id) => supabase.rpc('salida_verificada', { p_salida: id })));
  return new Set(ids.filter((_, i) => respuestas[i].data === true));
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
