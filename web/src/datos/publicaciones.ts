/**
 * PUBLICACIONES (acceso a datos): leer y escribir el muro de una comunidad.
 * La base decide quién ve y quién publica (RLS): lo del muro solo lo ven sus miembros,
 * y solo un miembro publica en él. Aquí solo se pide y se traduce a los nombres de la app.
 */
import 'server-only';
import { limpiarEnlace } from '@/dominio/enlaces';
import { limpiarTexto, type DatosPublicacion } from '@/dominio/publicaciones';
import { crearClienteServidor } from './supabase/servidor';

export type Publicacion = {
  id: string;
  autorId: string;
  autorNombre: string;
  texto: string;
  enlace: string | null;
  creada: string;
};

type Fila = {
  id: string; autor_id: string; texto: string; enlace: string | null; creada: string;
  perfiles: { nombre: string } | { nombre: string }[] | null;
};

function aPublicacion(f: Fila): Publicacion {
  const autor = Array.isArray(f.perfiles) ? f.perfiles[0] : f.perfiles;
  return { id: f.id, autorId: f.autor_id, autorNombre: autor?.nombre ?? 'Alguien', texto: f.texto, enlace: f.enlace, creada: f.creada };
}

/** Lo último del muro de una comunidad, lo más nuevo primero. */
export async function muroDe(comunidadId: string, limite = 30): Promise<Publicacion[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('publicaciones')
    .select('id, autor_id, texto, enlace, creada, perfiles(nombre)')
    .eq('comunidad_id', comunidadId)
    .eq('alcance', 'comunidad')
    .order('creada', { ascending: false })
    .limit(limite);
  if (error) throw new Error(`No se pudo leer el muro: ${error.message}`);
  return (data as Fila[]).map(aPublicacion);
}

export async function publicarEnMuro(comunidadId: string, datos: DatosPublicacion): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('publicaciones').insert({
    comunidad_id: comunidadId,
    texto: limpiarTexto(datos.texto),
    enlace: limpiarEnlace(datos.enlace),
    alcance: 'comunidad',
  });
  if (error) throw new Error(`No se pudo publicar: ${error.message}`);
}
