/**
 * PÚBLICO (acceso a datos): lo único que ve alguien sin cuenta. Una vista previa de unas ganas
 * (vista_publica_ganas): qué, día, zona, comunidad, cuántos faltan y quién invitó. Y la de una comunidad
 * (vista_publica_comunidad + ganas_publicas_de_comunidad): nombre, de qué se trata, cuántos son, quién invitó
 * y hasta 3 próximas ganas (qué, día, zona). Y /se-arma (ganas_por_armarse): hasta 10 ganas que aceptan gente.
 * En qué se apoyan unas ganas (confianza_publica_ganas): si una persona las revisó y cuánta gente llegó antes.
 * De unas ganas que ya pasaron (resultado_publico_ganas): si se armó y cuántos llegaron, solo números. Nunca quiénes son ni el lugar exacto. Nada más.
 * Si la base falla, lo que decide la página (la vista o el resultado) lanza y se ve "Esto no cargó": null es solo "no hay".
 * Lo que adorna (la tarjeta al compartir, la confianza, las próximas ganas) sale vacío y la página sigue.
 */
import 'server-only';
import type { ConfianzaDeGanas } from '@/dominio/confianza';
import { fallo } from './fallo';
import { leerConfigSupabase } from './supabase/config';
import { crearClienteServidor } from './supabase/servidor';

type Respuesta = { data: unknown; error: { message: string } | null };

/** La única fila de una función pública; null = no hay. */
function primeraFila<Fila>({ data }: Respuesta): Fila | null {
  return (data as Fila[] | null)?.[0] ?? null;
}

/** Igual, pero si la base falló lo dice en vez de confundirlo con "no hay". */
function primeraFilaOFallo<Fila>(que: string, respuesta: Respuesta): Fila | null {
  if (respuesta.error) fallo(que, respuesta.error);
  return primeraFila<Fila>(respuesta);
}

export type VistaPublica = {
  titulo: string; dia: string; zona: string | null; modalidad: 'presencial' | 'virtual';
  comunidad: string | null; area: string | null; minimo: number; van: number; invita: string | null;
};

async function pedirVistaDeGanas(eventoId: string, codigo: string | null): Promise<Respuesta> {
  const supabase = await crearClienteServidor();
  return supabase.rpc('vista_publica_ganas', { p_evento: eventoId, p_codigo: codigo });
}

/** Para la página. null = ya no están abiertas (o no son públicas). */
export async function vistaPublicaDeGanas(eventoId: string, codigo: string | null): Promise<VistaPublica | null> {
  return primeraFilaOFallo('leer la vista de las ganas', await pedirVistaDeGanas(eventoId, codigo));
}

/** Para la tarjeta y la imagen al compartir. null = no hay o no se pudo leer: sale la general. */
export async function ganasParaCompartir(eventoId: string, codigo: string | null): Promise<VistaPublica | null> {
  return primeraFila(await pedirVistaDeGanas(eventoId, codigo));
}

export type ConfianzaPublica = Omit<ConfianzaDeGanas, 'modalidad'>;

type FilaConfianza = Omit<ConfianzaPublica, 'revisadoEste'> & { revisado_este: boolean };

/** Quién arma esto, sin decir quién. null = no hay nada que contar o no se pudo leer: la página sigue igual, sin el bloque. */
export async function confianzaPublicaDeGanas(eventoId: string): Promise<ConfianzaPublica | null> {
  const supabase = await crearClienteServidor();
  const fila = primeraFila<FilaConfianza>(await supabase.rpc('confianza_publica_ganas', { p_evento: eventoId }));
  if (!fila) return null;
  const { revisado_este, ...numeros } = fila;
  return { ...numeros, revisadoEste: revisado_este };
}

export type ResultadoPublico = {
  titulo: string; dia: string; zona: string | null; modalidad: 'presencial' | 'virtual';
  minimo: number; sumados: number; seArmo: boolean; llegaron: number | null;
};

type FilaResultado = Omit<ResultadoPublico, 'seArmo'> & { se_armo: boolean };

/** ¿Se armó?: el resultado de unas ganas de adultos que ya terminaron. null = no hay nada que contar sin cuenta. */
export async function resultadoPublicoDeGanas(eventoId: string): Promise<ResultadoPublico | null> {
  const supabase = await crearClienteServidor();
  const fila = primeraFilaOFallo<FilaResultado>('leer cómo terminaron las ganas', await supabase.rpc('resultado_publico_ganas', { p_evento: eventoId }));
  if (!fila) return null;
  const { se_armo, ...resto } = fila;
  return { ...resto, seArmo: se_armo };
}

export type VistaPublicaComunidad = {
  nombre: string; descripcion: string | null; area: string | null; color: string | null;
  miembros: number; nacio: boolean; formaDeEntrar: string; invita: string | null;
};

export type GanasPublica = {
  id: string; titulo: string; dia: string; zona: string | null; modalidad: 'presencial' | 'virtual'; minimo: number; van: number;
};

type FilaVistaComunidad = Omit<VistaPublicaComunidad, 'formaDeEntrar'> & { forma_de_entrar: string };

async function pedirVistaDeComunidad(slug: string, codigo: string | null): Promise<Respuesta> {
  const supabase = await crearClienteServidor();
  return supabase.rpc('vista_publica_comunidad', { p_slug: slug, p_codigo: codigo });
}

/** Para la página. null = no se puede ver sin cuenta (o no existe). */
export async function vistaPublicaDeComunidad(slug: string, codigo: string | null): Promise<VistaPublicaComunidad | null> {
  return comoVistaDeComunidad(primeraFilaOFallo('leer la vista de la comunidad', await pedirVistaDeComunidad(slug, codigo)));
}

/** Para la tarjeta al compartir. null = no hay o no se pudo leer: sale la general. */
export async function comunidadParaCompartir(slug: string, codigo: string | null): Promise<VistaPublicaComunidad | null> {
  return comoVistaDeComunidad(primeraFila(await pedirVistaDeComunidad(slug, codigo)));
}

function comoVistaDeComunidad(fila: FilaVistaComunidad | null): VistaPublicaComunidad | null {
  if (!fila) return null;
  const { forma_de_entrar, ...resto } = fila;
  return { ...resto, formaDeEntrar: forma_de_entrar };
}

/** Las próximas ganas de una comunidad, para quien llega sin cuenta. null = no se pudieron leer (distinto de "no hay"). */
export async function ganasPublicasDeComunidad(slug: string): Promise<GanasPublica[] | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('ganas_publicas_de_comunidad', { p_slug: slug });
  return error ? null : (data as GanasPublica[] | null) ?? [];
}

/** Las ganas que se están armando, para /se-arma. null = no se pudieron leer (distinto de "no hay"). */
export async function ganasPorArmarse(): Promise<GanasPublica[] | null> {
  if (!leerConfigSupabase()) return null;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('ganas_por_armarse');
  return error ? null : (data as GanasPublica[] | null) ?? [];
}
