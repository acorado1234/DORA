/**
 * PUBLICACIONES (acceso a datos): leer y escribir el muro de una comunidad, reportar
 * y (admins) revisar lo reportado.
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
  oculta: boolean;
};

type Fila = {
  id: string; autor_id: string; texto: string; enlace: string | null; creada: string; oculta: boolean;
  perfiles: { nombre: string } | { nombre: string }[] | null;
};

const CAMPOS = 'id, autor_id, texto, enlace, creada, oculta, perfiles(nombre)';

function aPublicacion(f: Fila): Publicacion {
  const autor = Array.isArray(f.perfiles) ? f.perfiles[0] : f.perfiles;
  return { id: f.id, autorId: f.autor_id, autorNombre: autor?.nombre ?? 'Alguien', texto: f.texto, enlace: f.enlace, creada: f.creada, oculta: f.oculta };
}

/** Lo último del muro de una comunidad, lo más nuevo primero. */
export async function muroDe(comunidadId: string, limite = 30): Promise<Publicacion[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('publicaciones')
    .select(CAMPOS)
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

/** Reporta una publicación que veo (no la mía). La base lo revisa; con 3 personas, se oculta sola. */
export async function reportarPublicacion(publicacionId: string, motivo: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('reportes').insert({ objeto_tipo: 'publicacion', objeto_id: publicacionId, motivo });
  if (error) throw new Error(`No se pudo reportar: ${error.message}`);
}

export type PublicacionReportada = Publicacion & { comunidad: { nombre: string; slug: string } | null; motivos: string[]; personas: number };

/** Para admins: las publicaciones con reportes sin revisar, con sus motivos y cuántas personas. */
export async function publicacionesReportadas(): Promise<PublicacionReportada[]> {
  const supabase = await crearClienteServidor();
  const { data: reportes, error } = await supabase
    .from('reportes').select('objeto_id, autor_id, motivo').eq('objeto_tipo', 'publicacion').eq('resuelto', false).limit(500);
  if (error || !reportes?.length) return [];
  const porPublicacion = new Map<string, { motivos: Set<string>; personas: Set<string> }>();
  for (const r of reportes as { objeto_id: string; autor_id: string; motivo: string }[]) {
    const grupo = porPublicacion.get(r.objeto_id) ?? { motivos: new Set(), personas: new Set() };
    grupo.motivos.add(r.motivo);
    grupo.personas.add(r.autor_id);
    porPublicacion.set(r.objeto_id, grupo);
  }
  const { data } = await supabase.from('publicaciones').select(`${CAMPOS}, comunidades(nombre, slug)`).in('id', [...porPublicacion.keys()]);
  type F = Fila & { comunidades: { nombre: string; slug: string } | { nombre: string; slug: string }[] | null };
  return ((data ?? []) as F[]).map((f) => {
    const grupo = porPublicacion.get(f.id)!;
    const comunidad = Array.isArray(f.comunidades) ? f.comunidades[0] ?? null : f.comunidades;
    return { ...aPublicacion(f), comunidad, motivos: [...grupo.motivos], personas: grupo.personas.size };
  }).sort((a, b) => b.personas - a.personas);
}

/** Admin: dejarla visible u ocultarla. Cierra todos sus reportes abiertos. */
export async function resolverReporte(publicacionId: string, ocultar: boolean): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('resolver_reporte', { p_publicacion: publicacionId, p_ocultar: ocultar });
  if (error) throw new Error(`No se pudo revisar: ${error.message}`);
}

/** Quien creó la comunidad oculta una publicación ajena de su muro. La base lo revisa. */
export async function ocultarPublicacion(publicacionId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('ocultar_publicacion', { p_publicacion: publicacionId });
  if (error) throw new Error(`No se pudo ocultar: ${error.message}`);
}
