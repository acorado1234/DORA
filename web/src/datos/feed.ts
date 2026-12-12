/**
 * FEED (acceso a datos): "Para vos" (con o sin cuenta), el perfil de una comunidad (publicaciones con fotos,
 * me gusta, seguidores y sus números) y la tarjeta de una persona (frase y fotos).
 * Quién ve y quién escribe lo decide la base (migración 20261205230000_comunidad_como_perfil.sql);
 * aquí solo se pide y se traduce. Las fotos viajan con enlace firmado de 10 minutos.
 */
import 'server-only';
import type { TipoDeFoto } from '@/dominio/recuerdos';
import { aceptaInscripciones, diaCorto, fechaCorta } from '@/dominio/eventos';
import { fotoDeAdelantePorPerfil, rutaDeFotoDePerfil, rutaDeFotoDePublicacion } from '@/dominio/feed';
import { CARAS_EN_TARJETA } from '@/dominio/para-vos';
import { ganasParaCerca, unido, type Unido } from './eventos';
import { fallo } from './fallo';
import { ganasPublicasDeComunidad } from './publico';
import { crearClienteServidor } from './supabase/servidor';

const BUCKET_COMUNIDADES = 'comunidades';
const BUCKET_PERFILES = 'perfiles';
const SEGUNDOS_DEL_ENLACE = 600;

export type PublicacionDeFeed = {
  id: string;
  comunidad: { id: string; slug: string; nombre: string; color: string | null; area: string | null };
  texto: string | null;
  meGusta: number;
  creada: string;
  fotos: string[];
  mioMeGusta: boolean;
  laSigo: boolean;
};

export type NumerosDeComunidad = { seguidores: number; miembros: number; encuentros: number; publicaciones: number };

type FilaParaVos = {
  id: string; comunidad_id: string; slug: string; comunidad: string; color: string | null; area: string | null;
  texto: string | null; me_gusta: number; creada: string; fotos: string[]; mio_me_gusta: boolean; la_sigo: boolean;
};

/** "Para vos": lo que publican las comunidades abiertas, lo más nuevo primero (lo tuyo sube). Sin cuenta también. */
export async function paraVos(limite = 20): Promise<PublicacionDeFeed[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('para_vos', { p_limite: limite, p_antes: null });
  if (error || !data) return [];
  const filas = data as FilaParaVos[];
  const urlDe = await enlacesFirmados(BUCKET_COMUNIDADES, filas.flatMap((f) => f.fotos));
  return filas.map((f) => ({
    id: f.id,
    comunidad: { id: f.comunidad_id, slug: f.slug, nombre: f.comunidad, color: f.color, area: f.area },
    texto: f.texto, meGusta: f.me_gusta, creada: f.creada,
    fotos: f.fotos.map((r) => urlDe.get(r)).filter((u): u is string => Boolean(u)),
    mioMeGusta: f.mio_me_gusta, laSigo: f.la_sigo,
  }));
}

/** Unas ganas para la tarjeta de Para vos: qué, cuándo, dónde (zona, nunca dónde está alguien) y cuántos van. */
export type GanasDeParaVos = {
  id: string; titulo: string; cuando: string; zona: string | null; virtual: boolean;
  comunidad: string | null; minimo: number; van: number; caras: CaraConFoto[];
};

const COMUNIDADES_SIN_CUENTA = 5;

/**
 * Las ganas que se mezclan en Para vos (s50-1). Con cuenta, las mismas de Cerca que todavía aceptan gente
 * (la base ya filtra lo que cada quien puede ver: estudiantes solo su institución). Sin cuenta, solo lo público
 * de las comunidades que ya salen en el feed: qué, día, zona y cuántos van. Nunca quiénes son.
 */
export async function ganasParaVos(perfilId: string | null, publicaciones: PublicacionDeFeed[]): Promise<GanasDeParaVos[]> {
  if (perfilId) {
    const ahora = new Date();
    const ganas = (await ganasParaCerca(perfilId, 30)).filter((e) => aceptaInscripciones(e, ahora));
    const carasDe = await carasQueVan(ganas.map((e) => e.id));
    return ganas.map((e) => ({
      id: e.id, titulo: e.titulo, cuando: fechaCorta(e.iniciaEn), zona: e.area, virtual: e.modalidad === 'virtual',
      comunidad: e.comunidad, minimo: e.minimo, van: e.inscritos, caras: carasDe.get(e.id) ?? [],
    }));
  }
  const comunidades = [...new Map(publicaciones.map((p) => [p.comunidad.slug, p.comunidad.nombre])).entries()].slice(0, COMUNIDADES_SIN_CUENTA);
  const porComunidad = await Promise.all(comunidades.map(async ([slug, nombre]) =>
    (await ganasPublicasDeComunidad(slug)).map((g) => ({
      id: g.id, titulo: g.titulo, cuando: diaCorto(g.dia), zona: g.zona, virtual: g.modalidad === 'virtual',
      comunidad: nombre, minimo: g.minimo, van: g.van, caras: [],
    }))));
  return porComunidad.flat();
}

export type PublicacionDePerfil = { id: string; texto: string | null; meGusta: number; creada: string; fotos: string[]; mioMeGusta: boolean; autorId: string };

type FilaPerfil = {
  id: string; autor_id: string; texto: string | null; me_gusta: number; creada: string;
  publicacion_fotos: { ruta: string; orden: number }[];
};

/** Lo que una comunidad publicó en su perfil, lo más nuevo primero, con sus fotos y si ya le diste me gusta. */
export async function publicacionesDePerfil(comunidadId: string, limite = 30): Promise<PublicacionDePerfil[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('publicaciones')
    .select('id, autor_id, texto, me_gusta, creada, publicacion_fotos(ruta, orden)')
    .eq('comunidad_id', comunidadId).eq('alcance', 'perfil').eq('oculta', false)
    .order('creada', { ascending: false }).limit(limite);
  if (error) fallo('leer las publicaciones', error);
  const filas = (data ?? []) as FilaPerfil[];
  const rutas = (f: FilaPerfil) => [...f.publicacion_fotos].sort((a, b) => a.orden - b.orden).map((x) => x.ruta);
  const [urlDe, mios] = await Promise.all([
    enlacesFirmados(BUCKET_COMUNIDADES, filas.flatMap(rutas)),
    misMeGusta(filas.map((f) => f.id)),
  ]);
  return filas.map((f) => ({
    id: f.id, autorId: f.autor_id, texto: f.texto, meGusta: f.me_gusta, creada: f.creada,
    fotos: rutas(f).map((r) => urlDe.get(r)).filter((u): u is string => Boolean(u)),
    mioMeGusta: mios.has(f.id),
  }));
}

/** Una publicación (del perfil de una comunidad) que podés ver, con su comunidad. */
export async function publicacionDeFeed(id: string): Promise<(PublicacionDePerfil & { comunidadId: string }) | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('publicaciones')
    .select('id, autor_id, comunidad_id, texto, me_gusta, creada, publicacion_fotos(ruta, orden)')
    .eq('id', id).eq('alcance', 'perfil').maybeSingle();
  if (error || !data) return null;
  const fila = data as FilaPerfil & { comunidad_id: string };
  const rutas = [...fila.publicacion_fotos].sort((a, b) => a.orden - b.orden).map((x) => x.ruta);
  const [urlDe, mios] = await Promise.all([enlacesFirmados(BUCKET_COMUNIDADES, rutas), misMeGusta([fila.id])]);
  return {
    id: fila.id, autorId: fila.autor_id, comunidadId: fila.comunidad_id, texto: fila.texto, meGusta: fila.me_gusta, creada: fila.creada,
    fotos: rutas.map((r) => urlDe.get(r)).filter((u): u is string => Boolean(u)), mioMeGusta: mios.has(fila.id),
  };
}

async function misMeGusta(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('me_gusta').select('publicacion_id').in('publicacion_id', ids);
  return new Set((data ?? []).map((f: { publicacion_id: string }) => f.publicacion_id));
}

/** Seguidores, miembros, encuentros que se armaron y publicaciones. Si no se pueden leer, ceros. */
export async function numerosDeComunidad(comunidadId: string): Promise<NumerosDeComunidad> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc('numeros_de_comunidad', { p_comunidad: comunidadId });
  const fila = ((data ?? []) as NumerosDeComunidad[])[0];
  return { seguidores: fila?.seguidores ?? 0, miembros: fila?.miembros ?? 0, encuentros: fila?.encuentros ?? 0, publicaciones: fila?.publicaciones ?? 0 };
}

/** La foto más nueva de la comunidad, para el vidrio de fondo. Sin fotos, null (se usa su color). */
export async function fondoDeComunidad(comunidadId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from('publicacion_fotos').select('ruta').eq('comunidad_id', comunidadId)
    .order('creado', { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  return (await enlacesFirmados(BUCKET_COMUNIDADES, [data.ruta])).get(data.ruta) ?? null;
}

export async function laSigo(comunidadId: string, perfilId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('seguidores').select('comunidad_id').eq('comunidad_id', comunidadId).eq('perfil_id', perfilId).maybeSingle();
  return Boolean(data);
}

/** Seguir o dejar de seguir (la base solo deja comunidades abiertas y personas 18+). */
export async function cambiarSeguir(comunidadId: string, seguir: boolean, perfilId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = seguir
    ? await supabase.from('seguidores').insert({ comunidad_id: comunidadId })
    : await supabase.from('seguidores').delete().eq('comunidad_id', comunidadId).eq('perfil_id', perfilId);
  if (error && error.code !== '23505') fallo(seguir ? 'seguir' : 'dejar de seguir', error);
}

/** Dar o quitar el me gusta propio. El total lo cuenta la base. */
export async function cambiarMeGusta(publicacionId: string, meGusta: boolean, perfilId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = meGusta
    ? await supabase.from('me_gusta').insert({ publicacion_id: publicacionId })
    : await supabase.from('me_gusta').delete().eq('publicacion_id', publicacionId).eq('perfil_id', perfilId);
  if (error && error.code !== '23505') fallo('guardar el me gusta', error);
}

/** Crea la publicación del perfil (sin fotos todavía) y devuelve su id. */
export async function crearPublicacionDePerfil(comunidadId: string, texto: string | null): Promise<string> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('publicaciones')
    .insert({ comunidad_id: comunidadId, alcance: 'perfil', texto }).select('id').single();
  if (error || !data) fallo('publicar', error ?? { message: 'sin respuesta' });
  return data.id;
}

/** Sube una foto (ya sin EXIF ni GPS) a una publicación propia. Si la base no deja anotarla, el archivo se quita. */
export async function subirFotoDePublicacion(comunidadId: string, publicacionId: string, foto: Blob, tipo: TipoDeFoto, orden: number): Promise<void> {
  const supabase = await crearClienteServidor();
  const ruta = rutaDeFotoDePublicacion(comunidadId, publicacionId, crypto.randomUUID(), tipo);
  const { error: errorArchivo } = await supabase.storage.from(BUCKET_COMUNIDADES).upload(ruta, foto, { contentType: tipo, upsert: false });
  if (errorArchivo) fallo('subir la foto', errorArchivo);
  const { error } = await supabase.from('publicacion_fotos').insert({ publicacion_id: publicacionId, comunidad_id: comunidadId, ruta, orden });
  if (error) {
    await supabase.storage.from(BUCKET_COMUNIDADES).remove([ruta]);
    fallo('guardar la foto', error);
  }
}

/** Borra una publicación propia (si ninguna foto subió, para no dejarla vacía). */
export async function borrarPublicacionPropia(publicacionId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  await supabase.from('publicaciones').delete().eq('id', publicacionId);
}

export type FotoDePerfil = { id: string; url: string };

/** Las fotos del perfil de esta persona, en orden (las ve ella y, si las dos son 18+, cualquiera con sesión). */
export async function fotosDePerfil(perfilId: string): Promise<FotoDePerfil[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('perfil_fotos').select('id, ruta').eq('perfil_id', perfilId).order('orden').order('creado');
  if (error || !data) return [];
  const urlDe = await enlacesFirmados(BUCKET_PERFILES, data.map((f) => f.ruta));
  return data.flatMap((f) => (urlDe.get(f.ruta) ? [{ id: f.id, url: urlDe.get(f.ruta)! }] : []));
}

export type CaraConFoto = { perfilId: string; nombre: string; foto: string | null };

/** La foto de adelante de cada persona, con enlace firmado. La base solo la entrega con sesión y si las dos son 18+. */
async function fotoDeAdelanteDe(perfilIds: string[]): Promise<Map<string, string>> {
  if (perfilIds.length === 0) return new Map();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('perfil_fotos').select('perfil_id, ruta, orden').in('perfil_id', [...new Set(perfilIds)]);
  const adelante = fotoDeAdelantePorPerfil((data ?? []).map((f) => ({ perfilId: f.perfil_id, ruta: f.ruta, orden: f.orden })));
  const urlDe = await enlacesFirmados(BUCKET_PERFILES, [...adelante.values()]);
  return new Map([...adelante].flatMap(([id, ruta]) => (urlDe.get(ruta) ? [[id, urlDe.get(ruta)!] as const] : [])));
}

/** Les pone su foto a las caras ("Quiénes van", "Quiénes están"); quien no tiene, o no se puede ver, va con iniciales. */
export async function conFotos<T extends { perfilId: string }>(personas: T[]): Promise<(T & { foto: string | null })[]> {
  const fotos = await fotoDeAdelanteDe(personas.map((p) => p.perfilId));
  return personas.map((p) => ({ ...p, foto: fotos.get(p.perfilId) ?? null }));
}

/** Las primeras caras de quienes van a cada ganas (s50-3). La base solo muestra quién va a quien va o organiza. */
async function carasQueVan(eventoIds: string[]): Promise<Map<string, CaraConFoto[]>> {
  if (eventoIds.length === 0) return new Map();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('inscripciones').select('evento_id, perfil_id, perfiles!perfil_id(nombre)')
    .in('evento_id', eventoIds).order('creada', { ascending: true });
  type F = { evento_id: string; perfil_id: string; perfiles: Unido<{ nombre: string }> };
  const porGanas = new Map<string, { perfilId: string; nombre: string }[]>();
  for (const f of (data ?? []) as F[]) {
    const lista = porGanas.get(f.evento_id) ?? [];
    if (lista.length < CARAS_EN_TARJETA) lista.push({ perfilId: f.perfil_id, nombre: unido(f.perfiles)?.nombre ?? 'Alguien' });
    porGanas.set(f.evento_id, lista);
  }
  const fotos = await fotoDeAdelanteDe([...porGanas.values()].flat().map((c) => c.perfilId));
  return new Map([...porGanas].map(([id, caras]) => [id, caras.map((c) => ({ ...c, foto: fotos.get(c.perfilId) ?? null }))]));
}

export async function subirFotoDePerfil(perfilId: string, foto: Blob, tipo: TipoDeFoto, orden: number): Promise<void> {
  const supabase = await crearClienteServidor();
  const ruta = rutaDeFotoDePerfil(perfilId, crypto.randomUUID(), tipo);
  const { error: errorArchivo } = await supabase.storage.from(BUCKET_PERFILES).upload(ruta, foto, { contentType: tipo, upsert: false });
  if (errorArchivo) fallo('subir la foto', errorArchivo);
  const { error } = await supabase.from('perfil_fotos').insert({ ruta, orden });
  if (error) {
    await supabase.storage.from(BUCKET_PERFILES).remove([ruta]);
    fallo('guardar la foto', error);
  }
}

/** Quita una foto propia del perfil (la fila y el archivo). */
export async function quitarFotoDePerfil(fotoId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('perfil_fotos').delete().eq('id', fotoId).select('ruta').maybeSingle();
  if (error) fallo('quitar la foto', error);
  if (data) await supabase.storage.from(BUCKET_PERFILES).remove([data.ruta]);
}

/** La frase del perfil propio (o null para quitarla). */
export async function guardarFrase(perfilId: string, frase: string | null): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('perfiles').update({ frase }).eq('id', perfilId);
  if (error) fallo('guardar la frase', error);
}

export async function leerFrase(perfilId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('perfiles').select('frase').eq('id', perfilId).maybeSingle();
  return (data as { frase: string | null } | null)?.frase ?? null;
}

async function enlacesFirmados(bucket: string, rutas: string[]): Promise<Map<string, string>> {
  if (rutas.length === 0) return new Map();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(rutas, SEGUNDOS_DEL_ENLACE);
  return new Map((data ?? []).flatMap((e) => (e.path && e.signedUrl ? [[e.path, e.signedUrl] as const] : [])));
}
