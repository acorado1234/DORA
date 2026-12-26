/**
 * HORAS DE DORA (acceso a datos): las horas fijas por zona (tabla horas_dora). Las lee quien tiene sesión;
 * crearlas y apagarlas o encenderlas solo un admin (RLS). Máximo 4 activas por zona: lo frena la base.
 */
import 'server-only';
import type { DatosHoraDora, HoraDora } from '@/dominio/horas-dora';
import { crearClienteServidor } from './supabase/servidor';

export type HoraDoraGuardada = { id: string; zona: string; diaSemana: number; hora: string; activa: boolean };

const REPETIDA = '23505';
const PASA_EL_TOPE = '23514';

/** Todas las horas de DORA (activas y apagadas); null si la base no responde. */
export async function horasDora(): Promise<HoraDoraGuardada[] | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('horas_dora').select('id, zona, dia_semana, hora, activa').limit(200);
  if (error) return null;
  return data.map((h) => ({ id: h.id, zona: h.zona, diaSemana: h.dia_semana, hora: String(h.hora).slice(0, 5), activa: h.activa }));
}

/** Las horas activas de una zona, para el paso de fecha de "Tengo ganas de…"; sin zona o si la base no responde, ninguna. */
export async function horasDoraDeZona(zona: string | null): Promise<HoraDora[]> {
  if (!zona) return [];
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('horas_dora').select('dia_semana, hora').eq('zona', zona).eq('activa', true).limit(10);
  if (error) return [];
  return data.map((h) => ({ diaSemana: h.dia_semana, hora: String(h.hora).slice(0, 5) }));
}

/** Crea una hora (ya validada en dominio/). 'repetida' si ya existe; 'tope' si la zona ya tiene 4 activas. */
export async function crearHoraDora(d: DatosHoraDora): Promise<'ok' | 'repetida' | 'tope' | 'error'> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('horas_dora').insert({ zona: d.zona, dia_semana: d.diaSemana, hora: d.hora });
  return resultadoDeEscritura(error?.code);
}

/** Apagar o encender una hora. 'tope' si al encenderla la zona pasaría de 4 activas. */
export async function cambiarActivaHoraDora(id: string, activa: boolean): Promise<'ok' | 'tope' | 'error'> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('horas_dora').update({ activa }).eq('id', id);
  const resultado = resultadoDeEscritura(error?.code);
  return resultado === 'repetida' ? 'error' : resultado;
}

function resultadoDeEscritura(codigo: string | undefined): 'ok' | 'repetida' | 'tope' | 'error' {
  if (codigo === undefined) return 'ok';
  if (codigo === REPETIDA) return 'repetida';
  return codigo === PASA_EL_TOPE ? 'tope' : 'error';
}
