/**
 * PÚBLICO (acceso a datos): lo único que ve alguien sin cuenta. Una vista previa de unas ganas
 * (vista_publica_ganas): qué, día, zona, comunidad, cuántos faltan y quién invitó. Y la de una comunidad
 * (vista_publica_comunidad + ganas_publicas_de_comunidad): nombre, de qué se trata, cuántos son, quién invitó
 * y hasta 3 próximas ganas (qué, día, zona). Y /se-arma (ganas_por_armarse): hasta 10 ganas que aceptan gente.
 * De unas ganas que ya pasaron (resultado_publico_ganas): si se armó y cuántos llegaron, solo números. Nunca quiénes son ni el lugar exacto. Nada más.
 */
import 'server-only';
import { leerConfigSupabase } from './supabase/config';
import { crearClienteServidor } from './supabase/servidor';

export type VistaPublica = {
  titulo: string; dia: string; zona: string | null; modalidad: 'presencial' | 'virtual';
  comunidad: string | null; area: string | null; minimo: number; van: number; invita: string | null;
};

export async function vistaPublicaDeGanas(eventoId: string, codigo: string | null): Promise<VistaPublica | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('vista_publica_ganas', { p_evento: eventoId, p_codigo: codigo });
  if (error) return null;
  return ((data as VistaPublica[] | null) ?? [])[0] ?? null;
}

export type ResultadoPublico = {
  titulo: string; dia: string; zona: string | null; modalidad: 'presencial' | 'virtual';
  minimo: number; sumados: number; seArmo: boolean; llegaron: number | null;
};

type FilaResultado = Omit<ResultadoPublico, 'seArmo'> & { se_armo: boolean };

/** ¿Se armó?: el resultado de unas ganas de adultos que ya terminaron. null = no hay nada que contar sin cuenta. */
export async function resultadoPublicoDeGanas(eventoId: string): Promise<ResultadoPublico | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('resultado_publico_ganas', { p_evento: eventoId });
  const fila = error ? null : ((data as FilaResultado[] | null) ?? [])[0];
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

export async function vistaPublicaDeComunidad(slug: string, codigo: string | null): Promise<VistaPublicaComunidad | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('vista_publica_comunidad', { p_slug: slug, p_codigo: codigo });
  const fila = error ? null : ((data as FilaVistaComunidad[] | null) ?? [])[0];
  if (!fila) return null;
  const { forma_de_entrar, ...resto } = fila;
  return { ...resto, formaDeEntrar: forma_de_entrar };
}

export async function ganasPublicasDeComunidad(slug: string): Promise<GanasPublica[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('ganas_publicas_de_comunidad', { p_slug: slug });
  return error ? [] : (data as GanasPublica[] | null) ?? [];
}

/** Las ganas que se están armando, para /se-arma. null = no se pudieron leer (distinto de "no hay"). */
export async function ganasPorArmarse(): Promise<GanasPublica[] | null> {
  if (!leerConfigSupabase()) return null;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('ganas_por_armarse');
  return error ? null : (data as GanasPublica[] | null) ?? [];
}
