/**
 * HUECOS (acceso a datos): "Hay mesa", las mesas que un lugar aprobado le guarda a DORA.
 * Solo un admin carga y quita (lo hace cumplir la base con es_admin() y el trigger
 * revisar_hueco_lugar); quien tiene sesión ve solo los activos y futuros. Nadie borra.
 * En "Ideas para esta semana" salen los de los próximos 7 días; "Lo armo" los ata a las ganas nuevas (tomar_hueco).
 * Aquí solo se pide y se traduce; las reglas viven en dominio/huecos.ts.
 */
import 'server-only';
import { soloLasPrimeras, TAMANO_PAGINA } from '@/dominio/paginas';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

export type Hueco = { id: string; lugarId: string; lugar: string; iniciaEn: Date; duracionMin: number; cupo: number; nota: string; activo: boolean };
export type HuecoNuevo = { lugarId: string; iniciaEn: Date; cupo: number; nota: string };

type FilaHueco = {
  id: string; lugar_id: string; inicia_en: string; duracion_min: number; cupo: number; nota: string; activo: boolean;
  lugares: { nombre: string } | null;
};

const AVISO_DE_LA_BASE = 'P0001';
const SEMANA_MS = 7 * 86_400_000;

/** Un hueco como se ve en "Ideas para esta semana": con su zona y las ganas que ya lo tomaron, si hay. */
export type HuecoDeLaSemana = Hueco & { zona: string | null; eventoId: string | null; eventoCancelado: boolean };

type FilaHuecoDeLaSemana = Omit<FilaHueco, 'lugares'> & {
  evento_id: string | null; lugares: { nombre: string; zona: string | null } | null; eventos: { cancelado: boolean } | null;
};

function aHuecoDeLaSemana(h: FilaHuecoDeLaSemana): HuecoDeLaSemana {
  return {
    id: h.id, lugarId: h.lugar_id, lugar: h.lugares?.nombre ?? 'Lugar', zona: h.lugares?.zona ?? null, iniciaEn: new Date(h.inicia_en),
    duracionMin: h.duracion_min, cupo: h.cupo, nota: h.nota, activo: h.activo, eventoId: h.evento_id, eventoCancelado: h.eventos?.cancelado ?? false,
  };
}

const COLUMNAS_DE_LA_SEMANA = 'id, lugar_id, inicia_en, duracion_min, cupo, nota, activo, evento_id, lugares(nombre, zona), eventos(cancelado)';

/** Las mesas activas de los próximos 7 días, de la más próxima a la más lejana. */
export async function huecosDeLaSemana(ahora: Date = new Date()): Promise<HuecoDeLaSemana[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('huecos_lugar').select(COLUMNAS_DE_LA_SEMANA).eq('activo', true)
    .gt('inicia_en', ahora.toISOString()).lt('inicia_en', new Date(ahora.getTime() + SEMANA_MS).toISOString()).order('inicia_en');
  if (error) fallo('leer las mesas de la semana', error);
  return (data as unknown as FilaHuecoDeLaSemana[]).map(aHuecoDeLaSemana);
}

/** Una mesa activa y futura para llenar "Tengo ganas de…"; null si ya no está. */
export async function obtenerHueco(id: string, ahora: Date = new Date()): Promise<HuecoDeLaSemana | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('huecos_lugar').select(COLUMNAS_DE_LA_SEMANA)
    .eq('id', id).eq('activo', true).gt('inicia_en', ahora.toISOString()).maybeSingle();
  if (error) fallo('leer la mesa', error);
  return data ? aHuecoDeLaSemana(data as unknown as FilaHuecoDeLaSemana) : null;
}

/** "Lo armo": ata las ganas recién publicadas a su mesa. false si alguien la tomó primero o ya no calza. */
export async function tomarHueco(huecoId: string, eventoId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('tomar_hueco', { p_hueco: huecoId, p_evento: eventoId });
  return !error && data === true;
}

/** Para el panel de admin: los 30 huecos más próximos que todavía no pasaron (también los quitados) y si quedan más lejos. */
export async function huecosProximos(ahora: Date = new Date()): Promise<{ filas: Hueco[]; hayMas: boolean }> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('huecos_lugar')
    .select('id, lugar_id, inicia_en, duracion_min, cupo, nota, activo, lugares(nombre)')
    .gt('inicia_en', ahora.toISOString()).order('inicia_en').order('id').limit(TAMANO_PAGINA + 1);
  if (error) fallo('leer los huecos', error);
  return soloLasPrimeras((data as unknown as FilaHueco[]).map((h) => ({
    id: h.id, lugarId: h.lugar_id, lugar: h.lugares?.nombre ?? 'Lugar', iniciaEn: new Date(h.inicia_en),
    duracionMin: h.duracion_min, cupo: h.cupo, nota: h.nota, activo: h.activo,
  })));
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
