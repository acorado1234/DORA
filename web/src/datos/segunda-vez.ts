/**
 * TU SEGUNDA VEZ (acceso a datos, s78-1): las ganas que la base sugiere a quien ya fue una vez
 * (ganas_para_tu_segunda_vez: solo cifras, nunca quiénes). Si la base falla o no cumple, lista vacía
 * y no hay tarjeta. `miSegundaVez` junta además la clave (mi única llegada verificada) y si la cerré con la X
 * (tarjetas_cerradas). Las reglas viven en `dominio/segunda-vez.ts`; la tarjeta, en componentes/semana/TuSegundaVez.tsx.
 */
import 'server-only';
import { claveDeSegundaVez, debeMostrarSegundaVez, ganasDeLaTarjeta, type GanaParaSegundaVez } from '@/dominio/segunda-vez';
import { cerradasDe } from './hace-un-mes';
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

/** Los encuentros de mis llegadas verificadas (con 2 basta para saber que ya no es la primera vez). */
async function misLlegadasVerificadas(perfilId: string): Promise<string[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('llegadas').select('evento_id').eq('perfil_id', perfilId).eq('verificada', true).limit(2);
  return error || !data ? [] : data.map((f) => f.evento_id);
}

export type MiSegundaVez = { clave: string; ganas: GanaParaSegundaVez[] };

/** La tarjeta "Tu segunda vez" de Mi semana, o null si no toca (o si algo no se puede leer). */
export async function miSegundaVez(perfilId: string): Promise<MiSegundaVez | null> {
  const [ganas, llegadas, cerradas] = await Promise.all([
    ganasParaMiSegundaVez(), misLlegadasVerificadas(perfilId), cerradasDe('segunda_vez'),
  ]);
  const clave = claveDeSegundaVez(llegadas);
  return clave && debeMostrarSegundaVez(ganas, clave, cerradas) ? { clave, ganas: ganasDeLaTarjeta(ganas) } : null;
}
