/**
 * ¿QUÉ DÍA LES QUEDA? (datos, s63-2): las votaciones vigentes de una comunidad (dias_de: cuántas personas marcaron
 * cada horario, nunca quiénes), proponer 2 o 3 horarios (proponer_dias) y marcar los míos (votar_dias).
 * La base revisa todo otra vez: miembro 18+, comunidad abierta que ya nació, plazos y tope de 2 abiertas.
 * Al cerrar, quien propuso arma unas ganas con el día ganador y las ata a la votación (ligar_votacion, s63-3).
 */
import 'server-only';
import type { VotacionVista } from '@/dominio/que-dia';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

/** Los "no" que la base escribe para la persona (por ejemplo, "Ya tenés 2 votaciones abiertas"). */
const AVISO_DE_LA_BASE = 'P0001';

type FilaDeDia = {
  votacion_id: string; titulo: string; cierra_en: string; evento_id: string | null; propuse: boolean;
  votaron_otros: boolean; opcion_id: string; inicia_en: string; cuantos: number; mia: boolean;
};

/** Una fila por horario → una votación con sus horarios, en el orden que manda la base (la que cierra antes, primero). */
function agruparPorVotacion(filas: FilaDeDia[]): VotacionVista[] {
  const votaciones = new Map<string, VotacionVista>();
  for (const f of filas) {
    const v = votaciones.get(f.votacion_id) ?? {
      id: f.votacion_id, titulo: f.titulo, cierraEn: new Date(f.cierra_en), eventoId: f.evento_id,
      propuse: f.propuse, votaronOtros: f.votaron_otros, opciones: [],
    };
    v.opciones.push({ id: f.opcion_id, iniciaEn: new Date(f.inicia_en), votos: f.cuantos, mia: f.mia });
    votaciones.set(f.votacion_id, v);
  }
  return [...votaciones.values()];
}

export async function votacionesDe(comunidadId: string): Promise<VotacionVista[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('dias_de', { p_comunidad: comunidadId });
  if (error) fallo('leer las votaciones del día', error);
  return agruparPorVotacion((data ?? []) as FilaDeDia[]);
}

/** Devuelve el mensaje de la base si dice que no (no es miembro, tope de 2, horario muy pronto…). */
export async function proponerDias(comunidadId: string, titulo: string, horarios: Date[]): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('proponer_dias', {
    p_comunidad: comunidadId, p_titulo: titulo, p_horarios: horarios.map((h) => h.toISOString()),
  });
  if (!error) return null;
  if (error.code === AVISO_DE_LA_BASE) return error.message;
  return fallo('proponer los días', error);
}

/** Reemplaza mis horarios marcados en esa votación (vacío = quitar todo). */
export async function votarDias(votacionId: string, opciones: string[]): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('votar_dias', { p_votacion: votacionId, p_opciones: opciones });
  if (!error) return null;
  if (error.code === AVISO_DE_LA_BASE) return error.message;
  return fallo('guardar tu voto', error);
}

/** Una votación vigente de esa comunidad, para armarla (null si no está o no la veo). */
export async function votacionDe(comunidadId: string, votacionId: string): Promise<VotacionVista | null> {
  return (await votacionesDe(comunidadId)).find((v) => v.id === votacionId) ?? null;
}

/** Ata las ganas recién publicadas a su votación; la base avisa "Ya hay día" a quienes votaron ese horario. */
export async function ligarVotacion(votacionId: string, eventoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('ligar_votacion', { p_votacion: votacionId, p_evento: eventoId });
  if (!error) return null;
  if (error.code === AVISO_DE_LA_BASE) return error.message;
  return fallo('atar las ganas a la votación', error);
}
