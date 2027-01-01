/**
 * TU CIELO (acceso a datos, s18-1 parte 2): junta tus comunidades con su brillo y sus lazos.
 * La base da solo conteos (brillo_de_mis_comunidades, lazos_de_mis_comunidades): nunca quiénes.
 * Si alguna de las dos falla, el cielo se dibuja igual, tenue y sin líneas. Las reglas viven en `dominio/cielo.ts`.
 * CIELO DE GUATEMALA (s18-2a): cieloDeGuatemala() lee cielo_de_guatemala(), pública y solo con cantidades.
 */
import 'server-only';
import { armarCielo, ordenarDepartamentos, type Cielo, type DepartamentoDelCielo, type LazoDelCielo } from '@/dominio/cielo';
import { misComunidades } from './comunidades';
import { leerConfigSupabase } from './supabase/config';
import { crearClienteServidor } from './supabase/servidor';

/** Hasta cuántas estrellas entran en el cielo del perfil. */
const ESTRELLAS_MAX = 12;

type FilaBrillo = { comunidad_id: string; llegaron: number };
type FilaLazo = { comunidad_a: string; comunidad_b: string; en_comun: number };

async function brilloPorComunidad(): Promise<Map<string, number>> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('brillo_de_mis_comunidades');
  if (error || !Array.isArray(data)) return new Map();
  return new Map((data as FilaBrillo[]).map((f) => [f.comunidad_id, f.llegaron]));
}

async function lazosDeMisComunidades(): Promise<LazoDelCielo[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('lazos_de_mis_comunidades');
  if (error || !Array.isArray(data)) return [];
  return (data as FilaLazo[]).map((f) => ({ a: f.comunidad_a, b: f.comunidad_b, enComun: f.en_comun }));
}

export async function miCielo(perfilId: string): Promise<Cielo> {
  const [comunidades, brillo, lazos] = await Promise.all([
    misComunidades(perfilId, ESTRELLAS_MAX), brilloPorComunidad(), lazosDeMisComunidades(),
  ]);
  return armarCielo(comunidades.map((c) => ({ id: c.id, nombre: c.nombre, llegaronEstaSemana: brillo.get(c.id) ?? 0 })), lazos);
}

type FilaCieloDeGuatemala = { departamento: string | null; comunidades: number | null; personas: number | null };
export type CieloDeGuatemala = { total: number | null; departamentos: DepartamentoDelCielo[] };

/** El cielo de Guatemala de esta semana. Si la base falla o no está configurada, queda como "las primeras estrellas" (total null, sin lista). */
export async function cieloDeGuatemala(): Promise<CieloDeGuatemala> {
  if (!leerConfigSupabase()) return { total: null, departamentos: [] };
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('cielo_de_guatemala');
  if (error || !Array.isArray(data)) return { total: null, departamentos: [] };
  const filas = data as FilaCieloDeGuatemala[];
  const departamentos = filas.flatMap((f) => (f.departamento && f.personas !== null
    ? [{ departamento: f.departamento, comunidades: f.comunidades ?? 0, personas: f.personas }] : []));
  return { total: filas.find((f) => f.departamento === null)?.personas ?? null, departamentos: ordenarDepartamentos(departamentos) };
}
