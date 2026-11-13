/**
 * CUADERNO DE LA BETA (acceso a datos): pide a la base las 7 cantidades del camino de una persona
 * nueva. La base revisa que quien pregunta sea admin y nunca entrega ids ni nombres.
 */
import 'server-only';
import type { ConteosCuaderno } from '@/dominio/cuaderno';
import { crearClienteServidor } from './supabase/servidor';

/** Las cantidades de todo DORA, o null si la base no las entrega (no es admin o falló). */
export async function conteosDelCuaderno(): Promise<ConteosCuaderno | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('cuaderno_beta');
  type F = { con_cuenta: number; con_perfil: number; en_ganas: number; en_ganas_armadas: number; llegaron: number; contestaron: number; volvieron: number };
  const f = (data as F[] | null)?.[0];
  if (error || !f) return null;
  return {
    conCuenta: f.con_cuenta, conPerfil: f.con_perfil, enGanas: f.en_ganas, enGanasArmadas: f.en_ganas_armadas,
    llegaron: f.llegaron, contestaron: f.contestaron, volvieron: f.volvieron,
  };
}
