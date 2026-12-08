/**
 * CALENDARIO (acceso a datos): los encuentros de una persona para su calendario suscrito (s39-1).
 * Se pide con la clave secreta, sin sesión (el teléfono no tiene cookies de DORA): la base
 * (encuentros_de_calendario) devuelve solo los encuentros armados de la dueña de esa clave,
 * de ayer a 60 días, sin seña, punto de encuentro ni quiénes van. Clave inválida o vieja = lista vacía.
 */
import 'server-only';
import type { EventoParaCalendario, LugarParaCalendario } from '@/dominio/calendario';
import { crearClienteServidor } from './supabase/servidor';

type FilaDelCalendario = {
  id: string; titulo: string; modalidad: 'presencial' | 'virtual'; inicia_en: string; duracion_min: number;
  minimo: number; costo: string | null; cancelado: boolean; lugar_nombre: string | null; lugar_direccion: string | null;
};

export type EncuentroGuardado = { evento: EventoParaCalendario; lugar: LugarParaCalendario; cancelado: boolean };

function aEncuentro(f: FilaDelCalendario): EncuentroGuardado {
  return {
    evento: {
      id: f.id, titulo: f.titulo, modalidad: f.modalidad, iniciaEn: new Date(f.inicia_en),
      duracionMin: f.duracion_min, minimo: f.minimo, costo: f.costo,
    },
    lugar: f.lugar_nombre && f.lugar_direccion ? { nombre: f.lugar_nombre, direccion: f.lugar_direccion } : null,
    cancelado: f.cancelado,
  };
}

/** null si la clave no existe (o la base falló): la ruta responde 404 sin decir por qué. */
export async function encuentrosDeLaClave(clave: string): Promise<EncuentroGuardado[] | null> {
  const supabase = await crearClienteServidor();
  const [{ data: filas, error }, { data: existe }] = await Promise.all([
    supabase.rpc('encuentros_de_calendario', { p_clave: clave }),
    supabase.rpc('clave_calendario_existe', { p_clave: clave }),
  ]);
  if (error || !existe) return null;
  return ((filas as FilaDelCalendario[] | null) ?? []).map(aEncuentro);
}
