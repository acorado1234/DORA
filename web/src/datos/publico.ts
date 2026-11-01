/**
 * PÚBLICO (acceso a datos): lo único que ve alguien sin cuenta. Una vista previa de unas ganas
 * (vista_publica_ganas): qué, día, zona, comunidad, cuántos faltan y quién invitó. Nada más.
 */
import 'server-only';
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
