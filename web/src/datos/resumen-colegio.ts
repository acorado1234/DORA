/**
 * LO QUE MOVIÓ TU COLEGIO (acceso a datos, s74-2): pide a la base las cifras del mes de una comunidad oficial
 * y si quien mira la administra. La base decide quién puede (gestor verificado o admin) y esconde lo que sea menos de 5.
 */
import 'server-only';
import { leerResumenColegio, type ResumenColegio } from '@/dominio/resumen-colegio';
import { crearClienteServidor } from './supabase/servidor';

/** ¿Quien mira es gestor verificado de esta comunidad oficial? Ante cualquier falla, no. */
export async function soyGestorVerificado(comunidadId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('es_gestor_verificado', { p_comunidad: comunidadId });
  return !error && data === true;
}

/** Las cifras del mes (AAAA-MM-01), o null si la base no las entrega (no la administra o falló). */
export async function resumenDelMes(comunidadId: string, mes: string): Promise<ResumenColegio | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('resumen_colegio', { p_comunidad: comunidadId, p_mes: mes });
  const fila = (data as Record<string, unknown>[] | null)?.[0];
  if (error || !fila) return null;
  return leerResumenColegio(fila);
}
