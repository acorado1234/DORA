/**
 * PUBLICACIONES (acceso a datos): leer y escribir el muro de una comunidad, reportar
 * y (admins) revisar lo reportado.
 * La base decide quién ve y quién publica (RLS): lo del muro solo lo ven sus miembros,
 * y solo un miembro publica en él. Aquí solo se pide y se traduce a los nombres de la app.
 */
import 'server-only';
import { limpiarEnlace } from '@/dominio/enlaces';
import { cortarPagina, TAMANO_PAGINA, type Cursor, type Pagina } from '@/dominio/paginas';
import { limpiarTexto, type DatosPublicacion } from '@/dominio/publicaciones';
import { fallo } from './fallo';
import { despuesDe } from './paginas';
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

const CAMPOS = 'id, autor_id, texto, enlace, creada, oculta, perfiles!autor_id(nombre)';

function aPublicacion(f: Fila): Publicacion {
  const autor = Array.isArray(f.perfiles) ? f.perfiles[0] : f.perfiles;
  return { id: f.id, autorId: f.autor_id, autorNombre: autor?.nombre ?? 'Alguien', texto: f.texto, enlace: f.enlace, creada: f.creada, oculta: f.oculta };
}

/** El muro de una comunidad de a TAMANO_PAGINA, lo más nuevo primero; `desde` = dónde quedó la página anterior. */
export async function muroDe(comunidadId: string, desde: Cursor | null = null): Promise<Pagina<Publicacion>> {
  const supabase = await crearClienteServidor();
  let consulta = supabase
    .from('publicaciones')
    .select(CAMPOS)
    .eq('comunidad_id', comunidadId)
    .eq('alcance', 'comunidad')
    .order('creada', { ascending: false }).order('id', { ascending: false })
    .limit(TAMANO_PAGINA + 1);
  if (desde) consulta = consulta.or(despuesDe(desde, 'creada'));
  const { data, error } = await consulta;
  if (error) fallo('leer el muro', error);
  const { filas, siguiente } = cortarPagina((data as Fila[]).map((f) => ({ ...f, creado: f.creada })));
  return { filas: filas.map(aPublicacion), siguiente };
}

export async function publicarEnMuro(comunidadId: string, datos: DatosPublicacion): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('publicaciones').insert({
    comunidad_id: comunidadId,
    texto: limpiarTexto(datos.texto),
    enlace: limpiarEnlace(datos.enlace),
    alcance: 'comunidad',
  });
  if (error) fallo('publicar', error);
}

/** Reporta una publicación que veo (no la mía). La base lo revisa; con 3 personas, se oculta sola. */
export async function reportarPublicacion(publicacionId: string, motivo: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('reportes').insert({ objeto_tipo: 'publicacion', objeto_id: publicacionId, motivo });
  if (error) fallo('reportar', error);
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
  const { data } = await supabase.from('publicaciones').select(`${CAMPOS}, comunidades!comunidad_id(nombre, slug)`).in('id', [...porPublicacion.keys()]);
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
  if (error) fallo('revisar', error);
}

/** Quien creó la comunidad oculta una publicación ajena de su muro. La base lo revisa. */
export async function ocultarPublicacion(publicacionId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('ocultar_publicacion', { p_publicacion: publicacionId });
  if (error) fallo('ocultar', error);
}
