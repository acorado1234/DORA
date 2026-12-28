/**
 * ¿SEGUIMOS? (datos, s71-2): al abrir su comunidad, quien la organiza le pregunta a la base si está callada
 * (avisar_si_esta_callada deja el aviso en su campana una vez por silencio) y lee sus propios "Ahora no".
 * Quien no organiza no llama nada: organiza_la_comunidad lo dice antes. La regla vive en dominio/seguimos.ts.
 */
import 'server-only';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

export type ComunidadCallada = {
  ultimoEncuentro: string;
  ultimaEn: Date;
  llegaron: number;
  ahoraNoSeguidos: number;
  ultimoAhoraNoEn: Date | null;
};

/** null si no organizás esta comunidad o si no está callada. */
export async function comunidadCallada(comunidadId: string): Promise<ComunidadCallada | null> {
  const supabase = await crearClienteServidor();
  const { data: organizo, error: errorOrganizo } = await supabase.rpc('organiza_la_comunidad', { p_comunidad: comunidadId });
  if (errorOrganizo) fallo('ver si organizás esta comunidad', errorOrganizo);
  if (!organizo) return null;

  const { data, error } = await supabase.rpc('avisar_si_esta_callada', { p_comunidad: comunidadId });
  if (error) fallo('ver si la comunidad está callada', error);
  type F = { ultimo_encuentro: string; ultima_en: string; llegaron: number; ahora_no_seguidos: number };
  const fila = (data as F[] | null)?.[0];
  if (!fila) return null;

  const { data: ultimoNo, error: errorNo } = await supabase.from('seguimos_ahora_no').select('creado')
    .eq('comunidad_id', comunidadId).order('creado', { ascending: false }).limit(1).maybeSingle();
  if (errorNo) fallo('leer tus "Ahora no"', errorNo);
  return {
    ultimoEncuentro: fila.ultimo_encuentro, ultimaEn: new Date(fila.ultima_en), llegaron: fila.llegaron,
    ahoraNoSeguidos: fila.ahora_no_seguidos, ultimoAhoraNoEn: ultimoNo ? new Date(ultimoNo.creado) : null,
  };
}

/** "Ahora no": la base revisa que seas quien organiza. */
export async function decirAhoraNoSeguimos(comunidadId: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('seguimos_ahora_no').insert({ comunidad_id: comunidadId });
  if (error) fallo('guardar tu "Ahora no"', error);
}
