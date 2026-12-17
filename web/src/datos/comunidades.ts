/**
 * COMUNIDADES (acceso a datos): leer, crear, unirse (también con el enlace de un miembro) y salir.
 * Las reglas de quién puede hacer qué las pone la base (RLS); aquí solo se pide y se traduce
 * de los nombres de la base (snake_case) a los de la app.
 */
import 'server-only';
import { crearSlug, slugConCola, type CandidataArmarElProximo, type DatosComunidad, type TipoComunidad } from '@/dominio/comunidades';
import { crearCodigoInvitacion } from '@/dominio/invitaciones';
import type { ComunidadParaVecinas } from '@/dominio/comunidades-vecinas';
import { cortarPagina, TAMANO_PAGINA, type Cursor, type Pagina } from '@/dominio/paginas';
import type { RedesDeComunidad } from '@/dominio/redes';
import { fallo } from './fallo';
import { despuesDe } from './paginas';
import { crearClienteServidor } from './supabase/servidor';

export type Comunidad = {
  id: string;
  slug: string;
  nombre: string;
  tipo: TipoComunidad;
  area: string | null;
  descripcion: string | null;
  color: string | null;
  verificada: boolean;
  miembros: number;
  nacio: boolean;
  creadaPor: string | null;
  creada: string;
  /** abierta · primer_encuentro · invitacion (decisión del 31 oct). */
  formaDeEntrar: string;
  /** Instagram, TikTok y web que pone quien la creó (s13-1). Solo abiertas. */
  redes: RedesDeComunidad;
  /** Marca "Creador": la pone solo DORA. */
  deCreador: boolean;
};

export type Miembro = { perfilId: string; nombre: string; unido: string };

const CAMPOS = 'id, slug, nombre, tipo, area, descripcion, color, verificada, miembros, nacio, creada_por, creada, forma_de_entrar, instagram, tiktok, web, de_creador';

type FilaComunidad = {
  id: string; slug: string; nombre: string; tipo: TipoComunidad; area: string | null; descripcion: string | null;
  color: string | null; verificada: boolean; miembros: number; nacio: boolean; creada_por: string | null; creada: string;
  forma_de_entrar: string; instagram: string | null; tiktok: string | null; web: string | null; de_creador: boolean;
};

function aComunidad(f: FilaComunidad): Comunidad {
  return {
    id: f.id, slug: f.slug, nombre: f.nombre, tipo: f.tipo, area: f.area, descripcion: f.descripcion,
    color: f.color, verificada: f.verificada, miembros: f.miembros, nacio: f.nacio, creadaPor: f.creada_por, creada: f.creada,
    formaDeEntrar: f.forma_de_entrar,
    redes: { instagram: f.instagram, tiktok: f.tiktok, web: f.web }, deCreador: f.de_creador,
  };
}

/** Una página de comunidades, las más nuevas primero (dominio/paginas.ts). Sin cursor, la primera. */
export async function paginaDeComunidades(desde: Cursor | null = null): Promise<Pagina<Comunidad>> {
  const supabase = await crearClienteServidor();
  let consulta = supabase.from('comunidades_resumen').select(CAMPOS)
    .order('creada', { ascending: false }).order('id', { ascending: false }).limit(TAMANO_PAGINA + 1);
  if (desde) consulta = consulta.or(despuesDe(desde, 'creada'));
  const { data, error } = await consulta;
  if (error) fallo('leer las comunidades', error);
  const { filas, siguiente } = cortarPagina((data as FilaComunidad[]).map((f) => ({ ...f, creado: f.creada })));
  return { filas: filas.map(aComunidad), siguiente };
}

export async function obtenerComunidad(slug: string): Promise<Comunidad | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades_resumen').select(CAMPOS).eq('slug', slug).maybeSingle();
  if (error) fallo('leer la comunidad', error);
  return data ? aComunidad(data as FilaComunidad) : null;
}

export async function obtenerComunidadPorId(id: string): Promise<Comunidad | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades_resumen').select(CAMPOS).eq('id', id).maybeSingle();
  if (error) fallo('leer la comunidad', error);
  return data ? aComunidad(data as FilaComunidad) : null;
}

/** Ids de las comunidades donde está esta persona. */
export async function idsDeMisComunidades(perfilId: string): Promise<Set<string>> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('miembros').select('comunidad_id').eq('perfil_id', perfilId);
  if (error) fallo('leer tus comunidades', error);
  return new Set((data as { comunidad_id: string }[]).map((m) => m.comunidad_id));
}

/** Las comunidades de esta persona, las que ya nacieron primero. */
export async function misComunidades(perfilId: string, limite = 6): Promise<Comunidad[]> {
  const ids = [...(await idsDeMisComunidades(perfilId))];
  if (ids.length === 0) return [];
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades_resumen').select(CAMPOS).in('id', ids)
    .order('nacio', { ascending: false }).order('creada', { ascending: false }).limit(limite);
  if (error) fallo('leer tus comunidades', error);
  return (data as FilaComunidad[]).map(aComunidad);
}

/** Los primeros miembros de una comunidad, del más antiguo al más nuevo. */
export async function miembrosDe(comunidadId: string, limite = 24): Promise<Miembro[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('miembros')
    .select('perfil_id, unido, perfiles(nombre)')
    .eq('comunidad_id', comunidadId)
    .order('unido', { ascending: true })
    .limit(limite);
  if (error) fallo('leer los miembros', error);
  type Fila = { perfil_id: string; unido: string; perfiles: { nombre: string } | { nombre: string }[] | null };
  return (data as Fila[]).map((f) => {
    const perfil = Array.isArray(f.perfiles) ? f.perfiles[0] : f.perfiles;
    return { perfilId: f.perfil_id, unido: f.unido, nombre: perfil?.nombre ?? 'Alguien' };
  });
}

const CLAVE_REPETIDA = '23505';

/** Lo que se ve de una comunidad (nombre, de qué se trata, descripción, color), como lo guarda la base. */
function loQueSeVe(datos: DatosComunidad) {
  return { nombre: datos.nombre.replace(/\s+/g, ' ').trim(), area: datos.area, descripcion: datos.descripcion.trim() || null, color: datos.color };
}

/** Crea una comunidad abierta y devuelve su slug. Quien la crea queda como miembro (lo hace la base). */
export async function crearComunidad(datos: DatosComunidad): Promise<string> {
  const supabase = await crearClienteServidor();
  const base = crearSlug(datos.nombre);
  for (let intento = 0; intento < 4; intento++) {
    const slug = intento === 0 ? base : slugConCola(base);
    const { error } = await supabase.from('comunidades').insert({
      slug,
      ...loQueSeVe(datos),
      tipo: 'abierta',
      forma_de_entrar: datos.formaDeEntrar,
    });
    if (!error) return slug;
    if (error.code !== CLAVE_REPETIDA) fallo('crear la comunidad', error);
  }
  throw new Error('No se pudo crear la comunidad: no encontramos una dirección libre.');
}

/** Quien creó la comunidad (o sus gestores) cambia lo que se ve. La dirección (slug) no cambia. Devuelve el slug. */
export async function editarComunidad(comunidadId: string, datos: DatosComunidad): Promise<string> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades')
    .update(loQueSeVe(datos))
    .eq('id', comunidadId).select('slug');
  if (error) fallo('guardar los cambios', error);
  const filas = data as { slug: string }[];
  if (filas.length === 0) throw new Error('Solo quien creó la comunidad la edita.');
  return filas[0].slug;
}

export async function unirme(comunidadId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('miembros').insert({ comunidad_id: comunidadId });
  if (error && error.code !== CLAVE_REPETIDA) fallo('unirte', error);
}

export async function salir(comunidadId: string, perfilId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('miembros').delete().eq('comunidad_id', comunidadId).eq('perfil_id', perfilId);
  if (error) fallo('salir de la comunidad', error);
}

/** Varias comunidades por id (para mostrar de dónde son unas ganas). */
export async function comunidadesPorIds(ids: string[]): Promise<Comunidad[]> {
  if (ids.length === 0) return [];
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades_resumen').select(CAMPOS).in('id', ids);
  if (error) fallo('leer las comunidades', error);
  return (data as FilaComunidad[]).map(aComunidad);
}

/** Quien creó la comunidad (o sus gestores) cambia cómo se entra. La base lo revisa. */
export async function cambiarFormaDeEntrar(comunidadId: string, forma: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades').update({ forma_de_entrar: forma }).eq('id', comunidadId).select('id');
  if (error) fallo('cambiar cómo se entra', error);
  if ((data as unknown[]).length === 0) throw new Error('Solo quien creó la comunidad cambia cómo se entra.');
}

/** Quien creó la comunidad pone sus redes. La base revisa quién lo pide y que no sean chats privados. */
export async function guardarRedes(comunidadId: string, redes: RedesDeComunidad): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('guardar_redes_de_comunidad', {
    p_comunidad: comunidadId, p_instagram: redes.instagram, p_tiktok: redes.tiktok, p_web: redes.web,
  });
  if (error) fallo('guardar las redes', error);
}

/** Las comunidades abiertas, las más nuevas primero (para /admin/creadores y para elegir dónde armar). */
export async function comunidadesAbiertas(limite = 60): Promise<Comunidad[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades_resumen').select(CAMPOS).eq('tipo', 'abierta').order('creada', { ascending: false }).limit(limite);
  if (error) fallo('leer las comunidades abiertas', error);
  return (data as FilaComunidad[]).map(aComunidad);
}

/** Las comunidades que creó esta persona (para su perfil). */
export async function comunidadesCreadasPor(perfilId: string, limite = 12): Promise<Comunidad[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades_resumen').select(CAMPOS).eq('creada_por', perfilId).order('creada', { ascending: false }).limit(limite);
  if (error) fallo('leer tus comunidades', error);
  return (data as FilaComunidad[]).map(aComunidad);
}

/** DORA pone o quita la marca "Creador". La base revisa que sea admin y que la comunidad sea abierta. */
export async function marcarCreador(comunidadId: string, valor: boolean): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('marcar_creador', { p_comunidad: comunidadId, p_valor: valor });
  if (error) fallo('cambiar la marca Creador', error);
}

/** Mi código para invitar a esta comunidad (?de=). Si no lo tengo, lo crea. Solo miembros; si no, null. */
export async function miCodigoDeComunidad(comunidadId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('invitaciones_comunidad').select('codigo').eq('comunidad_id', comunidadId).maybeSingle();
  if (data) return (data as { codigo: string }).codigo;
  for (let intento = 0; intento < 3; intento++) {
    const codigo = crearCodigoInvitacion();
    const { error } = await supabase.from('invitaciones_comunidad').insert({ codigo, comunidad_id: comunidadId });
    if (!error) return codigo;
    if (error.code !== CLAVE_REPETIDA) return null;
  }
  return null;
}

/** "Ana M." si el código es de esta comunidad y esa persona sigue dentro; si no, null. */
export async function quienInvitaAComunidad(codigo: string, comunidadId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc('quien_invita_a_comunidad', { p_codigo: codigo, p_comunidad: comunidadId });
  return (data as string | null) ?? null;
}

/** Entrar con el enlace de un miembro. La base revisa el código y la forma de entrar. */
export async function unirmeConInvitacion(comunidadId: string, codigo: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('unirme_con_invitacion', { p_comunidad: comunidadId, p_codigo: codigo });
  if (error) fallo('entrar con la invitación', error);
}

/** Lo que pide tocaInvitarAOrganizar: llegadas verificadas de la persona en esa comunidad, si organizó ahí y su "Ahora no". */
export async function datosParaInvitarAOrganizar(perfilId: string, comunidadId: string) {
  const supabase = await crearClienteServidor();
  const [ganas, oculta] = await Promise.all([
    supabase.from('eventos').select('id, organizador_id').eq('comunidad_id', comunidadId),
    supabase.from('invitaciones_a_organizar_ocultas').select('hasta').eq('comunidad_id', comunidadId).maybeSingle(),
  ]);
  if (ganas.error) fallo('leer las ganas de la comunidad', ganas.error);
  if (oculta.error) fallo('leer tu "Ahora no"', oculta.error);
  const ids = ganas.data.map((g) => g.id);
  const llegadas = ids.length === 0
    ? { count: 0, error: null }
    : await supabase.from('llegadas').select('evento_id', { count: 'exact', head: true }).eq('perfil_id', perfilId).eq('verificada', true).in('evento_id', ids);
  if (llegadas.error) fallo('contar tus llegadas', llegadas.error);
  return {
    llegadasVerificadasEnComunidad: llegadas.count ?? 0,
    organizoEnComunidad: ganas.data.some((g) => g.organizador_id === perfilId),
    ocultaHasta: oculta.data ? new Date(oculta.data.hasta) : null,
  };
}

/** Cuántas comunidades revisa Mi semana para "Para armar" (las de las llegadas más recientes). */
const COMUNIDADES_PARA_ARMAR = 5;

/**
 * Para "Para armar" en Mi semana: las comunidades donde la persona llegó (verificado), de la llegada más reciente a la más vieja,
 * cada una con las últimas ganas a las que llegó ahí y lo que pide tocaInvitarAOrganizar. Quien elige es el dominio.
 */
export async function candidatasParaArmarElProximo(perfilId: string): Promise<CandidataArmarElProximo[]> {
  const supabase = await crearClienteServidor();
  const llegadas = await supabase.from('llegadas').select('evento_id').eq('perfil_id', perfilId).eq('verificada', true).limit(100);
  if (llegadas.error || llegadas.data.length === 0) return [];
  const ganas = await supabase.from('eventos').select('id, comunidad_id').in('id', llegadas.data.map((l) => l.evento_id))
    .eq('cancelado', false).not('comunidad_id', 'is', null).order('inicia_en', { ascending: false });
  if (ganas.error) return [];
  const ultimaPorComunidad = new Map<string, string>();
  for (const g of ganas.data as { id: string; comunidad_id: string }[]) {
    if (!ultimaPorComunidad.has(g.comunidad_id)) ultimaPorComunidad.set(g.comunidad_id, g.id);
  }
  const elegidas = [...ultimaPorComunidad].slice(0, COMUNIDADES_PARA_ARMAR);
  const [datos, comunidades] = await Promise.all([
    Promise.all(elegidas.map(([comunidadId]) => datosParaInvitarAOrganizar(perfilId, comunidadId))),
    comunidadesPorIds(elegidas.map(([comunidadId]) => comunidadId)),
  ]);
  const tipoDe = new Map(comunidades.map((c) => [c.id, c.tipo]));
  return elegidas.flatMap(([comunidadId, eventoId], i) => (tipoDe.has(comunidadId)
    ? [{ ...datos[i], comunidadId, eventoId, esInstitucion: tipoDe.get(comunidadId) === 'institucion' }]
    : []));
}

/** "Ahora no": DORA no vuelve a invitar a organizar en esta comunidad por 30 días. */
export async function ocultarInvitacionAOrganizar(comunidadId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('ocultar_invitacion_a_organizar', { p_comunidad: comunidadId });
  if (error) fallo('guardar tu "Ahora no"', error);
}

/** Las comunidades abiertas con lo justo para buscar vecinas (área, departamento y cuántos son). Sin personas. */
export async function comunidadesParaVecinas(): Promise<ComunidadParaVecinas[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('comunidades_resumen')
    .select('id, nombre, tipo, area, departamento, miembros').eq('tipo', 'abierta').limit(1000);
  if (error) fallo('leer las comunidades', error);
  return data as ComunidadParaVecinas[];
}
