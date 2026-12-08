/**
 * HUECOS (acceso a datos): "Hay mesa", las mesas que un lugar aprobado le guarda a DORA.
 * Solo un admin carga y quita (lo hace cumplir la base con es_admin() y el trigger
 * revisar_hueco_lugar); quien tiene sesión ve solo los activos y futuros. Nadie borra.
 * Aquí solo se pide y se traduce; las reglas viven en dominio/huecos.ts.
 */
import 'server-only';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

export type Hueco = { id: string; lugarId: string; lugar: string; iniciaEn: Date; duracionMin: number; cupo: number; nota: string; activo: boolean };
export type HuecoNuevo = { lugarId: string; iniciaEn: Date; cupo: number; nota: string };

type FilaHueco = {
  id: string; lugar_id: string; inicia_en: string; duracion_min: number; cupo: number; nota: string; activo: boolean;
  lugares: { nombre: string } | null;
};

const AVISO_DE_LA_BASE = 'P0001';

/** Para el panel de admin: los huecos que todavía no pasaron, también los quitados, del más próximo al más lejano. */
export async function huecosProximos(ahora: Date = new Date()): Promise<Hueco[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('huecos_lugar')
    .select('id, lugar_id, inicia_en, duracion_min, cupo, nota, activo, lugares(nombre)')
    .gt('inicia_en', ahora.toISOString()).order('inicia_en');
  if (error) fallo('leer los huecos', error);
  return (data as unknown as FilaHueco[]).map((h) => ({
    id: h.id, lugarId: h.lugar_id, lugar: h.lugares?.nombre ?? 'Lugar', iniciaEn: new Date(h.inicia_en),
    duracionMin: h.duracion_min, cupo: h.cupo, nota: h.nota, activo: h.activo,
  }));
}

/** Guarda un hueco ya revisado con dominio/. Si la base dice que no (lugar no aprobado, ya pasó), devuelve su mensaje. */
export async function agregarHueco(h: HuecoNuevo): Promise<{ error?: string }> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('huecos_lugar').insert({
    lugar_id: h.lugarId, inicia_en: h.iniciaEn.toISOString(), cupo: h.cupo, ...(h.nota ? { nota: h.nota } : {}),
  });
  if (error) return { error: error.code === AVISO_DE_LA_BASE ? error.message : 'No pudimos guardar la mesa. Probá otra vez.' };
  return {};
}

/** "Quitar": el hueco deja de verse, pero no se borra. */
export async function quitarHueco(id: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('huecos_lugar').update({ activo: false }).eq('id', id);
  if (error) fallo('quitar la mesa', error);
}
