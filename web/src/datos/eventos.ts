/**
 * EVENTOS (acceso a datos): leer, crear, inscribirse y salir. El catálogo de lugares vive en datos/lugares.ts.
 * Las reglas de fuego las hace cumplir la base (mínimo según riesgo, lugar del catálogo, decisión
 * 24 h antes, revisión del primer presencial, tardíos). Aquí solo se pide y se traduce.
 */
import 'server-only';
import { limpiarEnlace } from '@/dominio/enlaces';
import { prepararLoQueHaceFalta } from '@/dominio/hace-falta';
import { crearCodigoInvitacion } from '@/dominio/invitaciones';
import { contarSinConfirmar, DIAS_PARA_TODO_BIEN, puedeDecirTodoBien, repartirDespuesDelEncuentro, yaPasaronLas12Horas } from '@/dominio/llegadas';
import { sinBloqueadas } from '@/dominio/bloqueos';
import { aFechaGuatemala, decisionPara, prepararPuntoEncuentro, type DatosEvento, type Modalidad } from '@/dominio/eventos';
import { conBloqueo } from './bloqueos';
import { fallo } from './fallo';
import { mandarAvisosDespues } from './mandar-avisos';
import { misSalidasTempranas } from './salidas';
import { crearClienteServidor } from './supabase/servidor';

export type Revision = 'no_requiere' | 'pendiente' | 'aprobada' | 'rechazada';

export type Evento = {
  id: string;
  comunidadId: string | null;
  organizadorId: string;
  titulo: string;
  descripcion: string | null;
  modalidad: Modalidad;
  detalleLugar: string | null;
  lugarId: string | null;
  iniciaEn: Date;
  duracionMin: number;
  cierraEn: Date;
  minimo: number;
  maximo: number | null;
  cancelado: boolean;
  inscritos: number;
  revision: Revision;
  /** ¿Cuánto gasto?: gratis | poco | medio; null en ganas viejas (dominio/costo.ts). */
  costo: string | null;
  /** ¿Ya hubo "Se armó"? Con eso, si alguien se baja después de la decisión, otra persona toma el lugar (s47-1). */
  seArmo?: boolean;
};

/** Un dato suelto que puede no estar. `cargo: false` = la base no contestó, distinto de "no hay" (`cargo: true` con texto null). */
export type DatoLeido = { cargo: boolean; texto: string | null };

/** Una lista que puede no haber cargado. `cargo: false` = la base no contestó, distinto de "no hay nada" (`cargo: true` con filas vacías). */
export type ListaLeida<T> = { cargo: boolean; filas: T[] };

const NO_CARGO: ListaLeida<never> = { cargo: false, filas: [] };

export type Asistente = { perfilId: string; nombre: string };

const CAMPOS = 'id, comunidad_id, organizador_id, titulo, descripcion, modalidad, lugar, lugar_id, inicia_en, duracion_min, cierra_en, minimo, minimo_efectivo, maximo, cancelado, inscritos, revision, costo, se_armo';

type Fila = {
  id: string; comunidad_id: string | null; organizador_id: string; titulo: string; descripcion: string | null;
  modalidad: Modalidad; lugar: string | null; lugar_id: string | null; inicia_en: string; duracion_min: number;
  cierra_en: string; minimo: number; minimo_efectivo: number; maximo: number | null; cancelado: boolean; inscritos: number; revision: Revision; costo: string | null; se_armo: boolean;
};

function aEvento(f: Fila): Evento {
  return {
    id: f.id, comunidadId: f.comunidad_id, organizadorId: f.organizador_id, titulo: f.titulo, descripcion: f.descripcion,
    modalidad: f.modalidad, detalleLugar: f.lugar, lugarId: f.lugar_id, iniciaEn: new Date(f.inicia_en),
    duracionMin: f.duracion_min, cierraEn: new Date(f.cierra_en), minimo: f.minimo_efectivo, maximo: f.maximo,
    cancelado: f.cancelado, inscritos: f.inscritos, revision: f.revision, costo: f.costo, seArmo: f.se_armo,
  };
}

/** Lo que trae Supabase al unir otra tabla: a veces uno, a veces una lista de uno. */
export type Unido<T> = T | T[] | null;

export function unido<T>(v: Unido<T>): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

/** Los próximos eventos de una comunidad (y los que terminaron hace poco), del más cercano al más lejano. */
export async function eventosDeComunidad(comunidadId: string, limite = 20): Promise<Evento[]> {
  const supabase = await crearClienteServidor();
  const desde = new Date(Date.now() - 6 * 3_600_000).toISOString();
  const { data, error } = await supabase
    .from('eventos_resumen').select(CAMPOS)
    .eq('comunidad_id', comunidadId).eq('cancelado', false).gte('inicia_en', desde)
    .order('inicia_en', { ascending: true }).limit(limite);
  if (error) fallo('leer las ganas', error);
  return (data as Fila[]).map(aEvento);
}

export async function obtenerEvento(id: string): Promise<Evento | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('eventos_resumen').select(CAMPOS).eq('id', id).maybeSingle();
  if (error) fallo('leer esas ganas', error);
  return data ? aEvento(data as Fila) : null;
}

/** Quiénes van, del primero en apuntarse al último. La base solo los muestra a quien va, a quien organiza y a un admin; a los demás, vacío. */
export async function asistentesDe(eventoId: string, limite = 60): Promise<Asistente[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('inscripciones').select('perfil_id, perfiles!perfil_id(nombre)')
    .eq('evento_id', eventoId).order('creada', { ascending: true }).limit(limite);
  if (error) fallo('leer quién va', error);
  type F = { perfil_id: string; perfiles: Unido<{ nombre: string }> };
  return (data as F[]).map((f) => ({ perfilId: f.perfil_id, nombre: unido(f.perfiles)?.nombre ?? 'Alguien' }));
}

/** El enlace de un virtual: la base solo lo entrega a quien organiza y a inscritos cuando despegó. */
export async function enlaceDe(eventoId: string): Promise<DatoLeido> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('eventos_enlaces').select('url').eq('evento_id', eventoId).maybeSingle();
  return { cargo: !error, texto: (data as { url: string } | null)?.url ?? null };
}

/** Las ganas de esta persona (las que organiza y a las que dijo "Yo también") que no terminaron hace más de 6 h. */
export async function misGanas(perfilId: string, limite = 40): Promise<Evento[]> {
  const supabase = await crearClienteServidor();
  const { data: suyas, error: e1 } = await supabase.from('inscripciones').select('evento_id').eq('perfil_id', perfilId);
  if (e1) fallo('leer tus ganas', e1);
  const desde = new Date(Date.now() - 6 * 3_600_000).toISOString();
  const apuntada = (suyas as { evento_id: string }[]).map((i) => i.evento_id);
  const filtro = apuntada.length > 0
    ? `organizador_id.eq.${perfilId},id.in.(${apuntada.join(',')})`
    : `organizador_id.eq.${perfilId}`;
  const { data, error } = await supabase
    .from('eventos_resumen').select(CAMPOS)
    .or(filtro).eq('cancelado', false).gte('inicia_en', desde)
    .order('inicia_en', { ascending: true }).limit(limite);
  if (error) fallo('leer tus ganas', error);
  return (data as Fila[]).map(aEvento);
}

/**
 * "Lo que quiero hacer" (s26-4): las ganas que tiró esta persona y todavía no empiezan, de la más cercana a la más lejana.
 * La base solo entrega las que quien mira puede leer; qué se muestra en el perfil lo decide dominio/lo-que-quiero-hacer.ts.
 */
export async function ganasQueTiro(perfilId: string, limite = 31): Promise<Evento[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('eventos_resumen').select(CAMPOS)
    .eq('organizador_id', perfilId).eq('cancelado', false).gte('inicia_en', new Date().toISOString())
    .order('inicia_en', { ascending: true }).limit(limite);
  if (error) fallo('leer lo que quiere hacer', error);
  return (data as Fila[]).map(aEvento);
}

/**
 * Las próximas ganas con ritmo semanal que vienen de unas a las que esta persona llegó ("Se repite el jueves").
 * Quién las ve de verdad (publicadas, que no organice, que acepten "Voy") lo decide dominio/ritmo.ts.
 */
export async function seRepitenDeMisLlegadas(perfilId: string): Promise<Evento[]> {
  const supabase = await crearClienteServidor();
  const { data: llegadas } = await supabase.from('llegadas').select('evento_id').eq('perfil_id', perfilId).order('creada', { ascending: false }).limit(30);
  const anteriores = (llegadas ?? []).map((l) => l.evento_id as string);
  if (anteriores.length === 0) return [];
  const { data: nuevas } = await supabase.from('eventos').select('id')
    .in('viene_de', anteriores).not('ritmo', 'is', null).eq('cancelado', false).gte('inicia_en', new Date().toISOString()).limit(10);
  const ids = (nuevas ?? []).map((n) => n.id as string);
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('eventos_resumen').select(CAMPOS).in('id', ids).order('inicia_en', { ascending: true });
  if (error) return [];
  return (data as Fila[]).map(aEvento);
}

/** Cuántas veces dijo "Yo también" esta persona (en cualquier momento, terminadas incluidas). */
export async function contarMisYoTambien(perfilId: string): Promise<number> {
  const supabase = await crearClienteServidor();
  const { count, error } = await supabase.from('inscripciones').select('evento_id', { count: 'exact', head: true }).eq('perfil_id', perfilId);
  if (error) fallo('contar tus "Yo también"', error);
  return count ?? 0;
}

/** ¿Ya le aprobaron un presencial? Si no, su próximo presencial pide propósito y espera revisión. */
export async function tienePresencialAprobado(perfilId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { count, error } = await supabase
    .from('eventos').select('id', { count: 'exact', head: true })
    .eq('organizador_id', perfilId).eq('modalidad', 'presencial').eq('revision', 'aprobada');
  if (error) fallo('revisar tus ganas', error);
  return (count ?? 0) > 0;
}

/** Crea el evento (ya validado con dominio/) y devuelve su id. */
/** Crea unas ganas. Con `vieneDe` (unas anteriores propias), la base avisa "Otra vez" a quienes iban. */
export async function crearEvento(comunidadId: string, d: DatosEvento, vieneDe: string | null = null): Promise<string> {
  const supabase = await crearClienteServidor();
  const modalidad = d.modalidad as Modalidad;
  const inicia = aFechaGuatemala(d.fecha, d.hora);
  if (!inicia) throw new Error('Fecha inválida.');
  const presencial = modalidad === 'presencial';
  const { data, error } = await supabase.from('eventos').insert({
    comunidad_id: comunidadId,
    titulo: d.titulo.replace(/\s+/g, ' ').trim(),
    descripcion: d.descripcion.trim() || null,
    modalidad,
    inicia_en: inicia.toISOString(),
    duracion_min: Number(d.duracionMin),
    cierra_en: decisionPara(modalidad, inicia).toISOString(),
    minimo: Number(d.minimo),
    maximo: d.maximo.trim() ? Number(d.maximo) : null,
    lugar_id: presencial ? d.lugarId : null,
    lugar: null,
    proposito: presencial ? d.proposito.trim() || null : null,
    viene_de: vieneDe,
    costo: d.costo,
  }).select('id').single();
  if (error) fallo('crear las ganas', error);
  const id = (data as { id: string }).id;

  // El punto de encuentro no frena la publicación: si no se guardó, quien organiza lo pone en la página.
  const punto = presencial ? prepararPuntoEncuentro(d.puntoEncuentro) : '';
  if (punto) await supabase.from('puntos_encuentro').insert({ evento_id: id, texto: punto });

  const enlace = presencial ? null : limpiarEnlace(d.enlace);
  if (enlace) {
    const { error: e } = await supabase.from('eventos_enlaces').insert({ evento_id: id, url: enlace });
    if (e) fallo('guardar el enlace', e);
  }

  // Lo que hace falta tampoco frena: quien organiza lo puede poner después en la página.
  const cosa = prepararLoQueHaceFalta(d.haceFalta);
  if (cosa) await supabase.from('eventos_hace_falta').insert({ evento_id: id, cosa });
  return id;
}

const CLAVE_REPETIDA = '23505';

/**
 * Apunta a esta persona. Con el código de quien la invitó, queda quién fue (la base lo revisa).
 * Devuelve el mensaje de la base si no se pudo (cerró, sin cupo…).
 * Si con esta persona se armó, el aviso sale al teléfono después de responder.
 */
export async function inscribirme(eventoId: string, codigoInvitacion?: string | null): Promise<string | null> {
  const supabase = await crearClienteServidor();
  let invitadoPor: string | null = null;
  if (codigoInvitacion) {
    const { data } = await supabase.rpc('invitador_de', { p_codigo: codigoInvitacion, p_evento: eventoId });
    invitadoPor = (data as string | null) ?? null;
  }
  const { error } = await supabase.from('inscripciones').insert({ evento_id: eventoId, ...(invitadoPor ? { invitado_por: invitadoPor } : {}) });
  if (error && error.code !== CLAVE_REPETIDA) return error.message;
  mandarAvisosDespues();
  return null;
}

export async function cancelarInscripcion(eventoId: string, perfilId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('inscripciones').delete().eq('evento_id', eventoId).eq('perfil_id', perfilId);
  if (error) fallo('cancelar tu lugar', error);
}

export type EventoPorRevisar = {
  id: string;
  titulo: string;
  iniciaEn: Date;
  creado: Date;
  descripcion: string | null;
  proposito: string | null;
  detalleLugar: string | null;
  lugar: LugarPorRevisar | null;
  comunidad: { nombre: string; slug: string } | null;
  organizador: string;
  organizadorId: string;
  /** Lo que quien organiza pidió en "¿Hace falta algo?": la gente que va lo lee, así que también se revisa. */
  haceFalta: string | null;
};

export type LugarPorRevisar = {
  nombre: string; direccion: string; zona: string | null; tipo: string; tipoOsm: string | null; osmId: string | null; nuevo: boolean;
};

/** Para el admin: los presenciales que esperan revisión (regla de fuego 3), el que más lleva esperando primero. */
export async function eventosPorRevisar(limite = 50): Promise<EventoPorRevisar[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('eventos')
    .select('id, organizador_id, titulo, descripcion, inicia_en, creado, proposito, lugar, lugares(nombre, direccion, zona, tipo, tipo_osm, osm_id, estado), comunidades(nombre, slug), perfiles!organizador_id(nombre), eventos_hace_falta(cosa)')
    .eq('revision', 'pendiente').eq('cancelado', false).gte('inicia_en', new Date().toISOString())
    .order('creado', { ascending: true }).limit(limite);
  if (error) fallo('leer lo que espera revisión', error);
  type F = {
    id: string; organizador_id: string; titulo: string; descripcion: string | null; inicia_en: string; creado: string; proposito: string | null; lugar: string | null;
    lugares: Unido<{ nombre: string; direccion: string; zona: string | null; tipo: string; tipo_osm: string | null; osm_id: string | null; estado: string }>;
    comunidades: Unido<{ nombre: string; slug: string }>;
    perfiles: Unido<{ nombre: string }>;
    eventos_hace_falta: Unido<{ cosa: string }>;
  };
  return (data as F[]).map((f) => ({
    id: f.id, titulo: f.titulo, descripcion: f.descripcion, iniciaEn: new Date(f.inicia_en), creado: new Date(f.creado), proposito: f.proposito,
    detalleLugar: f.lugar, lugar: aLugarPorRevisar(unido(f.lugares)), comunidad: unido(f.comunidades), organizador: unido(f.perfiles)?.nombre ?? 'Alguien', organizadorId: f.organizador_id,
    haceFalta: unido(f.eventos_hace_falta)?.cosa ?? null,
  }));
}

function aLugarPorRevisar(l: { nombre: string; direccion: string; zona: string | null; tipo: string; tipo_osm: string | null; osm_id: string | null; estado: string } | null): LugarPorRevisar | null {
  if (!l) return null;
  return { nombre: l.nombre, direccion: l.direccion, zona: l.zona, tipo: l.tipo, tipoOsm: l.tipo_osm, osmId: l.osm_id, nuevo: l.estado === 'en_revision' };
}

/** El título, la descripción y lo que hace falta que el admin tenía en pantalla al decidir. */
export type TextoLeido = Pick<EventoPorRevisar, 'titulo' | 'descripcion' | 'haceFalta'>;

/** Solo un admin: la base lo revisa otra vez y además apunta a quien organiza. false si el texto o lo que hace falta ya no es lo que se leyó: hay que volver a leerlo. */
export async function aprobarEvento(id: string, leido: TextoLeido): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('aprobar_evento_leido', {
    p_evento: id, p_titulo: leido.titulo, p_descripcion: leido.descripcion, p_hace_falta: leido.haceFalta,
  });
  if (!error) return true;
  if (error.message.startsWith('Cambió el texto')) return false;
  return fallo('aprobar las ganas', error);
}

export async function rechazarEvento(id: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('rechazar_evento', { p_evento: id });
  if (error) fallo('rechazar las ganas', error);
}

/** Solo un admin: rechaza el lugar nuevo, estas ganas y las demás que lo esperaban. */
export async function rechazarLugar(eventoId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('rechazar_lugar', { p_evento: eventoId });
  if (error) fallo('rechazar el lugar', error);
}

/**
 * Para Cerca: ganas publicadas que todavía no empiezan, sin las que organizás ni a las que ya
 * dijiste "Yo también" (esas viven en Mi semana), ni las de alguien con quien hay un bloqueo (s46-2). Trae el área de su comunidad para ordenar.
 */
export async function ganasParaCerca(perfilId: string, limite = 80): Promise<(Evento & { area: string | null; comunidad: string | null })[]> {
  const supabase = await crearClienteServidor();
  const { data: suyas, error: e1 } = await supabase.from('inscripciones').select('evento_id').eq('perfil_id', perfilId);
  if (e1) fallo('leer tus ganas', e1);
  const apuntada = new Set((suyas as { evento_id: string }[]).map((i) => i.evento_id));
  const { data, error } = await supabase
    .from('eventos_resumen').select(CAMPOS)
    .eq('cancelado', false).in('revision', ['no_requiere', 'aprobada']).neq('organizador_id', perfilId)
    .gte('inicia_en', new Date().toISOString())
    .order('inicia_en', { ascending: true }).limit(limite);
  if (error) fallo('leer las ganas de Cerca', error);
  const todas = (data as Fila[]).map(aEvento).filter((e) => !apuntada.has(e.id));
  const eventos = sinBloqueadas(todas, await conBloqueo(todas.map((e) => e.organizadorId)), (e) => e.organizadorId);
  const ids = [...new Set(eventos.map((e) => e.comunidadId).filter((id): id is string => !!id))];
  if (ids.length === 0) return eventos.map((e) => ({ ...e, area: null, comunidad: null }));
  const { data: comunidades, error: e2 } = await supabase.from('comunidades_resumen').select('id, nombre, area').in('id', ids);
  if (e2) fallo('leer las comunidades de Cerca', e2);
  const porId = new Map((comunidades as { id: string; nombre: string; area: string | null }[]).map((c) => [c.id, c]));
  return eventos.map((e) => {
    const c = e.comunidadId ? porId.get(e.comunidadId) : undefined;
    return { ...e, area: c?.area ?? null, comunidad: c?.nombre ?? null };
  });
}

export type Llegada = { perfilId: string; nombre: string; verificada: boolean };

/** Quiénes ya llegaron. La base solo se lo entrega a quienes están apuntados y a admins. */
export async function llegadasDe(eventoId: string): Promise<Llegada[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('llegadas').select('perfil_id, verificada, perfiles(nombre)')
    .eq('evento_id', eventoId).order('creada', { ascending: true });
  if (error) return [];
  type F = { perfil_id: string; verificada: boolean; perfiles: Unido<{ nombre: string }> };
  return (data as F[]).map((f) => ({ perfilId: f.perfil_id, nombre: unido(f.perfiles)?.nombre ?? 'Alguien', verificada: f.verificada }));
}

/**
 * "Ya llegué". `verificada` la calculó el teléfono; a la base solo va ese sí/no, nunca coordenadas.
 * La base revisa que estés apuntado y que sea la hora. Devuelve el motivo si no se pudo.
 */
export async function marcarLlegada(eventoId: string, verificada: boolean): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('llegadas').insert({ evento_id: eventoId, verificada });
  if (!error || error.code === CLAVE_REPETIDA) return null;
  return 'Todavía no se puede marcar: "Ya llegué" se abre 30 min antes de la hora.';
}

/** El punto de encuentro: la base solo lo entrega a quien organiza, a quienes se sumaron y a admins. */
export async function puntoDeEncuentro(eventoId: string): Promise<DatoLeido> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('puntos_encuentro').select('texto').eq('evento_id', eventoId).maybeSingle();
  return { cargo: !error, texto: (data as { texto: string } | null)?.texto ?? null };
}

/**
 * Pone, cambia o quita (texto vacío) el punto de encuentro. Solo funciona para quien organiza (RLS).
 * Primero intenta cambiarlo y, si no había, lo crea: la base no deja tocar evento_id al actualizar.
 */
export async function guardarPuntoDeEncuentro(eventoId: string, texto: string): Promise<void> {
  const supabase = await crearClienteServidor();
  if (!texto) {
    const { error } = await supabase.from('puntos_encuentro').delete().eq('evento_id', eventoId);
    if (error) fallo('quitar el punto de encuentro', error);
    return;
  }
  const { data, error } = await supabase.from('puntos_encuentro')
    .update({ texto, actualizado: new Date().toISOString() }).eq('evento_id', eventoId).select('evento_id');
  if (error) fallo('guardar el punto de encuentro', error);
  if ((data as unknown[]).length > 0) return;
  const { error: e2 } = await supabase.from('puntos_encuentro').insert({ evento_id: eventoId, texto });
  if (e2) fallo('guardar el punto de encuentro', e2);
}

/**
 * Cambia el nombre y la descripción de unas ganas (ya preparados con dominio/).
 * Solo funciona para quien organiza (RLS); devuelve false si la base no dejó cambiar nada.
 */
export async function editarQueYDeQue(eventoId: string, cambios: { titulo: string; descripcion: string | null }): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('eventos')
    .update({ titulo: cambios.titulo, descripcion: cambios.descripcion }).eq('id', eventoId).select('id');
  if (error) fallo('editar las ganas', error);
  return (data as unknown[]).length > 0;
}

/** Mi voto de "¿Repetimos?" en estas ganas: true, false o null si todavía no voté. */
export async function miVotoRepetir(eventoId: string): Promise<boolean | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('repeticiones').select('quiere').eq('evento_id', eventoId).maybeSingle();
  return (data as { quiere: boolean } | null)?.quiere ?? null;
}

/** Vota o cambia el voto. La base revisa que hayas llegado y que ya hayan terminado. */
export async function votarRepetir(eventoId: string, quiere: boolean): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('repeticiones').update({ quiere }).eq('evento_id', eventoId).select('evento_id');
  if (!error && (data as unknown[]).length > 0) return null;
  const { error: e2 } = await supabase.from('repeticiones').insert({ evento_id: eventoId, quiere });
  return e2 ? 'Se vota cuando terminan y solo si marcaste "Ya llegué".' : null;
}

/** Cuántos quieren repetir. Solo quien organiza (o un admin) recibe el número; nunca quién. */
export async function contarRepetimos(eventoId: string): Promise<number | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('contar_repetimos', { p_evento: eventoId });
  return error ? null : (data as number);
}

/** ¿Marqué "Ya llegué" en estas ganas? (La base solo me deja ver llegadas si estoy apuntado.) */
export async function llegue(eventoId: string, perfilId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('llegadas').select('perfil_id').eq('evento_id', eventoId).eq('perfil_id', perfilId).maybeSingle();
  return data !== null;
}

/** ¿Dije "Yo también" en estas ganas? (Lo mío siempre lo puedo leer.) */
export async function estoyApuntada(eventoId: string, perfilId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('inscripciones').select('perfil_id').eq('evento_id', eventoId).eq('perfil_id', perfilId).maybeSingle();
  return data !== null;
}

/** Ganas en persona que organicé, terminadas en las últimas 2 semanas, con suficientes "Repetimos" para proponerlas otra vez. */
export async function ganasParaRepetir(perfilId: string): Promise<(Evento & { quierenRepetir: number })[]> {
  const supabase = await crearClienteServidor();
  const ahora = Date.now();
  const { data, error } = await supabase
    .from('eventos_resumen').select(CAMPOS)
    .eq('organizador_id', perfilId).eq('modalidad', 'presencial').eq('cancelado', false)
    .gte('inicia_en', new Date(ahora - 14 * 24 * 3_600_000).toISOString()).lte('inicia_en', new Date(ahora).toISOString())
    .order('inicia_en', { ascending: false }).limit(10);
  if (error) return [];
  const terminadas = (data as Fila[]).map(aEvento).filter((e) => e.iniciaEn.getTime() + e.duracionMin * 60_000 <= ahora);
  const conConteo = await Promise.all(terminadas.map(async (e) => ({ ...e, quierenRepetir: (await contarRepetimos(e.id)) ?? 0 })));
  return conConteo;
}

/**
 * Quiénes van por primera vez a unas ganas de esta comunidad (sin contar a quien organiza).
 * Lo calcula la base: la app no lee inscripciones de otras ganas, y solo responde a quien ya ve a los inscritos.
 */
export async function primerasVeces(eventoId: string): Promise<Set<string>> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('primeras_veces', { p_evento: eventoId });
  if (error) return new Set();
  return new Set((data ?? []) as string[]);
}

/** A quiénes ya les dio la bienvenida quien organiza en estas ganas (la base solo se lo muestra a quien organiza y a cada persona). */
export async function bienvenidasDe(eventoId: string): Promise<Set<string>> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('bienvenidas').select('perfil_id').eq('evento_id', eventoId);
  return new Set(((data ?? []) as { perfil_id: string }[]).map((b) => b.perfil_id));
}

/** Quien organiza le da la bienvenida a alguien que llegó. La base revisa todo y lo hace miembro. */
export async function darBienvenida(eventoId: string, perfilId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('bienvenidas').insert({ evento_id: eventoId, perfil_id: perfilId });
  if (!error || error.code === CLAVE_REPETIDA) return null;
  return 'Se da la bienvenida a quien ya marcó "Ya llegué".';
}

/** Para "Ya hay unas ganas así": las ganas publicadas de una comunidad que todavía vienen, sin las mías ni a las que ya voy. */
export async function ganasDeLaComunidadSinMi(comunidadId: string, perfilId: string): Promise<Evento[]> {
  const supabase = await crearClienteServidor();
  const [{ data, error }, { data: mias }] = await Promise.all([
    supabase.from('eventos_resumen').select(CAMPOS)
      .eq('comunidad_id', comunidadId).eq('cancelado', false).in('revision', ['no_requiere', 'aprobada']).neq('organizador_id', perfilId)
      .gte('inicia_en', new Date().toISOString()).order('inicia_en', { ascending: true }).limit(40),
    supabase.from('inscripciones').select('evento_id').eq('perfil_id', perfilId),
  ]);
  if (error) return [];
  const voy = new Set(((mias ?? []) as { evento_id: string }[]).map((i) => i.evento_id));
  return (data as Fila[]).map(aEvento).filter((e) => !voy.has(e.id));
}

/** Mi código para invitar a estas ganas: el que ya tengo o uno nuevo. Solo si ya voy (lo revisa la base). */
export async function miCodigoDeInvitacion(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('invitaciones').select('codigo').eq('evento_id', eventoId).maybeSingle();
  if (data) return (data as { codigo: string }).codigo;
  for (let intento = 0; intento < 3; intento++) {
    const codigo = crearCodigoInvitacion();
    const { error } = await supabase.from('invitaciones').insert({ codigo, evento_id: eventoId });
    if (!error) return codigo;
    if (error.code !== CLAVE_REPETIDA) return null;
  }
  return null;
}

/** "Ana M." si el código es de estas ganas y esa persona sigue dentro; si no, null. */
export async function quienInvita(codigo: string, eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc('quien_invita', { p_codigo: codigo, p_evento: eventoId });
  return (data as string | null) ?? null;
}

/** Con quién voy en cada una de estas ganas (quien me invitó y a quienes invité, si siguen dentro). Solo nombre con inicial. */
export async function vanJuntos(eventoIds: string[]): Promise<Map<string, string[]>> {
  const juntos = new Map<string, string[]>();
  if (eventoIds.length === 0) return juntos;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('van_juntos', { p_eventos: eventoIds });
  if (error) return juntos;
  for (const f of data as { evento_id: string; nombre: string }[]) juntos.set(f.evento_id, [...(juntos.get(f.evento_id) ?? []), f.nombre]);
  return juntos;
}

export type ResultadoEncuentro = {
  eventoId: string; titulo: string; iniciaEn: Date; minimo: number; seArmo: boolean; sumados: number; llegaron: number; verificados: number;
};

/** Los últimos encuentros en persona con sus números. La base solo se los da a admins (todos) y a quien organiza (los suyos). */
export async function resultadosDeEncuentros(limite = 30): Promise<ResultadoEncuentro[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('resultados_eventos')
    .select('evento_id, titulo, inicia_en, minimo, se_armo, sumados, llegaron, llegaron_verificados')
    .order('inicia_en', { ascending: false }).limit(limite);
  if (error) fallo('leer los resultados', error);
  type F = { evento_id: string; titulo: string; inicia_en: string; minimo: number; se_armo: boolean; sumados: number; llegaron: number; llegaron_verificados: number };
  return (data as F[]).map((f) => ({
    eventoId: f.evento_id, titulo: f.titulo, iniciaEn: new Date(f.inicia_en), minimo: f.minimo, seArmo: f.se_armo,
    sumados: f.sumados, llegaron: f.llegaron, verificados: f.llegaron_verificados,
  }));
}

export type Sena = { perfilId: string; nombre: string; texto: string };

/** Las señas que puedo ver: la mía siempre; las de las demás personas apuntadas, solo cerca de la hora (lo decide la base). */
export async function senasDe(eventoId: string): Promise<ListaLeida<Sena>> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('senas').select('perfil_id, texto, perfiles(nombre)').eq('evento_id', eventoId).order('creada');
  if (error) return NO_CARGO;
  type F = { perfil_id: string; texto: string; perfiles: Unido<{ nombre: string }> };
  return { cargo: true, filas: (data as F[]).map((f) => ({ perfilId: f.perfil_id, texto: f.texto, nombre: unido(f.perfiles)?.nombre ?? 'Alguien' })) };
}

/** Pone, cambia o quita (vacío) mi seña. La base revisa que esté apuntado. */
export async function guardarSena(eventoId: string, texto: string): Promise<void> {
  const supabase = await crearClienteServidor();
  if (!texto) {
    const { error } = await supabase.from('senas').delete().eq('evento_id', eventoId);
    if (error) fallo('quitar tu seña', error);
    return;
  }
  const { data, error } = await supabase.from('senas').update({ texto }).eq('evento_id', eventoId).select('evento_id');
  if (error) fallo('guardar tu seña', error);
  if ((data as unknown[]).length > 0) return;
  const { error: e2 } = await supabase.from('senas').insert({ evento_id: eventoId, texto });
  if (e2) fallo('guardar tu seña', e2);
}

/* ===== ¿Todo bien? (privado: solo la persona y el equipo de DORA) ===== */

/** Mi respuesta a "¿Todo bien?" en estas ganas, o null si no contesté. */
export async function miTodoBien(eventoId: string): Promise<{ bien: boolean; detalle: string | null } | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('todo_bien').select('bien, detalle').eq('evento_id', eventoId).maybeSingle();
  return (data as { bien: boolean; detalle: string | null } | null) ?? null;
}

/** Contesta o cambia la respuesta. La base revisa que ibas y que estás a tiempo. */
export async function decirTodoBien(eventoId: string, bien: boolean, detalle: string | null): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('todo_bien').update({ bien, detalle }).eq('evento_id', eventoId).select('evento_id');
  if (!error && (data as unknown[]).length > 0) return null;
  const { error: e2 } = await supabase.from('todo_bien').insert({ evento_id: eventoId, bien, detalle });
  return e2 ? 'Se contesta desde que empiezan hasta 7 días después, si ibas.' : null;
}

/**
 * Después del encuentro: ganas en persona de los últimos días donde iba (o que organicé) sin "¿Todo bien?" contestado,
 * repartidas entre "¿Ya estás en casa?" (me fui temprano, o marqué "Ya llegué" y terminó hace 30 min a 12 h) y el "¿Todo bien?" de siempre.
 */
export async function pendientesDespuesDelEncuentro(perfilId: string): Promise<{ yaEnCasa: Evento[]; todoBien: Evento[] }> {
  const supabase = await crearClienteServidor();
  const ahora = new Date();
  const { data, error } = await supabase
    .from('eventos_resumen').select(CAMPOS)
    .eq('modalidad', 'presencial').eq('cancelado', false)
    .gte('inicia_en', new Date(ahora.getTime() - (DIAS_PARA_TODO_BIEN + 1) * 24 * 3_600_000).toISOString()).lte('inicia_en', ahora.toISOString())
    .order('inicia_en', { ascending: false }).limit(50);
  if (error) return { yaEnCasa: [], todoBien: [] };
  const recientes = (data as Fila[]).map(aEvento);
  if (recientes.length === 0) return { yaEnCasa: [], todoBien: [] };
  const ids = recientes.map((e) => e.id);
  const [{ data: mias }, { data: contestadas }, { data: llegadas }, salidas] = await Promise.all([
    supabase.from('inscripciones').select('evento_id').eq('perfil_id', perfilId).in('evento_id', ids),
    supabase.from('todo_bien').select('evento_id').eq('perfil_id', perfilId).in('evento_id', ids),
    supabase.from('llegadas').select('evento_id').eq('perfil_id', perfilId).in('evento_id', ids),
    misSalidasTempranas(perfilId, ids),
  ]);
  const idsDe = (filas: unknown) => new Set(((filas ?? []) as { evento_id: string }[]).map((f) => f.evento_id));
  const [voy, yaContesto, llegue] = [idsDe(mias), idsDe(contestadas), idsDe(llegadas)];
  const sinContestar = recientes
    .filter((e) => !yaContesto.has(e.id) && puedeDecirTodoBien(e, voy.has(e.id) || e.organizadorId === perfilId, ahora)).slice(0, 3);
  return repartirDespuesDelEncuentro(sinContestar, llegue, ahora, salidas);
}

export type AlgoNoBien = { eventoId: string; titulo: string; iniciaEn: Date; nombre: string; detalle: string | null; creado: Date; organizadorId: string | null };

/** Para el equipo de DORA: cada "Algo no estuvo bien", lo más nuevo primero. La base solo se lo da a admins. */
export async function algoNoEstuvoBien(): Promise<ListaLeida<AlgoNoBien>> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('todo_bien').select('evento_id, detalle, creado, perfiles(nombre), eventos(titulo, inicia_en, organizador_id)')
    .eq('bien', false).order('creado', { ascending: false }).limit(100);
  if (error) return NO_CARGO;
  type F = { evento_id: string; detalle: string | null; creado: string; perfiles: Unido<{ nombre: string }>; eventos: Unido<{ titulo: string; inicia_en: string; organizador_id: string }> };
  return { cargo: true, filas: (data as F[]).map((f) => ({
    eventoId: f.evento_id, detalle: f.detalle, creado: new Date(f.creado), nombre: unido(f.perfiles)?.nombre ?? 'Alguien',
    titulo: unido(f.eventos)?.titulo ?? 'Unas ganas', iniciaEn: new Date(unido(f.eventos)?.inicia_en ?? f.creado), organizadorId: unido(f.eventos)?.organizador_id ?? null,
  })) };
}

export type SinConfirmar = { eventoId: string; titulo: string; iniciaEn: Date; llegaron: number; sinConfirmar: number };

/**
 * Para el equipo de DORA: encuentros en persona de las últimas 48 h que terminaron hace 12 h o más,
 * con cuántas personas marcaron "Ya llegué" y siguen sin contestar "¿Todo bien?". Solo números:
 * ni nombres, ni ubicación, ni teléfono. La base solo le da todas las filas a admins.
 * Si cualquiera de las tres lecturas falla, no cargó: un número a medias escondería un caso.
 */
export async function sinConfirmarA12h(): Promise<ListaLeida<SinConfirmar>> {
  const supabase = await crearClienteServidor();
  const ahora = new Date();
  const { data, error } = await supabase.from('eventos')
    .select('id, titulo, inicia_en, duracion_min, modalidad')
    .eq('modalidad', 'presencial').eq('cancelado', false)
    .gte('inicia_en', new Date(ahora.getTime() - 48 * 3_600_000).toISOString())
    .order('inicia_en', { ascending: false }).limit(50);
  if (error) return NO_CARGO;
  type F = { id: string; titulo: string; inicia_en: string; duracion_min: number; modalidad: string };
  const pasados = (data as F[])
    .map((f) => ({ id: f.id, titulo: f.titulo, iniciaEn: new Date(f.inicia_en), duracionMin: f.duracion_min, modalidad: f.modalidad }))
    .filter((e) => yaPasaronLas12Horas(e, ahora));
  if (pasados.length === 0) return { cargo: true, filas: [] };
  const ids = pasados.map((e) => e.id);
  const [{ data: llegadas, error: e1 }, { data: contestadas, error: e2 }] = await Promise.all([
    supabase.from('llegadas').select('evento_id, perfil_id').in('evento_id', ids),
    supabase.from('todo_bien').select('evento_id, perfil_id').in('evento_id', ids),
  ]);
  type P = { evento_id: string; perfil_id: string };
  if (e1 || e2) return NO_CARGO;
  const deEste = (filas: unknown, id: string) => (filas as P[]).filter((f) => f.evento_id === id).map((f) => f.perfil_id);
  const filas = pasados
    .map((e) => {
      const llegaron = deEste(llegadas, e.id);
      return { eventoId: e.id, titulo: e.titulo, iniciaEn: e.iniciaEn, llegaron: llegaron.length, sinConfirmar: contarSinConfirmar(llegaron, new Set(deEste(contestadas, e.id))) };
    })
    .filter((r) => r.llegaron > 0);
  return { cargo: true, filas };
}

// ===== ¿Seguís yendo? =====

/** "Sí, voy": la base solo deja confirmar la propia inscripción y deja el aviso como resuelto. */
export async function confirmarAsistencia(eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('confirmar_asistencia', { p_evento: eventoId });
  return error ? 'No pudimos guardar tu respuesta. ¿Seguís apuntada o apuntado? Probá otra vez.' : null;
}

/** Quién confirmó: la base entrega solo mi fila, o todas si organizo. */
export async function confirmacionesDe(eventoId: string): Promise<{ perfilId: string; confirmadoEn: Date | null }[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('confirmaciones_de', { p_evento: eventoId });
  if (error) return [];
  return (data as { perfil_id: string; confirmado_en: string | null }[]).map((f) => ({
    perfilId: f.perfil_id, confirmadoEn: f.confirmado_en ? new Date(f.confirmado_en) : null,
  }));
}
