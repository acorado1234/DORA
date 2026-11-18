/**
 * PANEL DE LA COMUNIDAD (acceso a datos): pide a la base las 3 cantidades de una comunidad.
 * La base revisa que quien pregunta la haya creado (o sea admin) y nunca entrega ids ni nombres.
 */
import 'server-only';
import type { ConteosPanel } from '@/dominio/panel';
import { crearClienteServidor } from './supabase/servidor';

/** Las cantidades de la comunidad, o null si la base no las entrega (no la creó o falló). */
export async function conteosDelPanel(comunidadId: string): Promise<ConteosPanel | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('panel_de_comunidad', { p_comunidad: comunidadId });
  const f = (data as ConteosPanel[] | null)?.[0];
  if (error || !f) return null;
  return { apuntados: f.apuntados, llegaron: f.llegaron, volvieron: f.volvieron };
}
