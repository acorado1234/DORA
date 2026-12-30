/**
 * HITOS CELEBRADOS (acceso a datos, s72-1b): pide a la base el escalón que una comunidad ya alcanzó.
 * La base decide quién lo ve (solo miembros o admin) y entrega solo el escalón, nunca el número exacto.
 */
import 'server-only';
import { crearClienteServidor } from './supabase/servidor';

/** El escalón (10, 25, 50…) de personas que la comunidad movió, o null (bajo 10, no es miembro o falló). */
export async function hitoDeLaComunidad(comunidadId: string): Promise<number | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('hito_de_comunidad', { p_comunidad: comunidadId });
  return !error && typeof data === 'number' ? data : null;
}
