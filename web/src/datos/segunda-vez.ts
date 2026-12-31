/**
 * TU SEGUNDA VEZ (acceso a datos, s78-1): las ganas que la base sugiere a quien ya fue una vez
 * (ganas_para_tu_segunda_vez: solo cifras, nunca quiénes). Si la base falla o no cumple, lista vacía
 * y no hay tarjeta. Las reglas del texto viven en `dominio/segunda-vez.ts`.
 */
import 'server-only';
import type { GanaParaSegundaVez } from '@/dominio/segunda-vez';
import { crearClienteServidor } from './supabase/servidor';

type FilaSegundaVez = {
  evento_id: string;
  titulo: string;
  inicia_en: string;
  lugar: string | null;
  apuntados: number;
  conocidos: number | null;
};

export async function ganasParaMiSegundaVez(): Promise<GanaParaSegundaVez[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('ganas_para_tu_segunda_vez');
  if (error || !Array.isArray(data)) return [];
  return (data as FilaSegundaVez[]).map((f) => ({
    eventoId: f.evento_id,
    titulo: f.titulo,
    iniciaEn: new Date(f.inicia_en),
    lugar: f.lugar,
    apuntados: f.apuntados,
    conocidos: f.conocidos,
  }));
}
