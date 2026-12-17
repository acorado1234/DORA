/**
 * "ME GUSTARÍA" (datos): lo que cada persona querría hacer en una zona (tabla quereres) y cuántas quieren lo mismo
 * (quereres_por_zona). La base solo deja ver, agregar y quitar lo propio, y da el número desde 3 personas, nunca quiénes.
 */
import 'server-only';
import type { ConteoDeIdea, Marca } from '@/dominio/me-gustaria';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

const YA_ESTABA = '23505';
/** Los "no" que la base escribe para la persona (por ejemplo, el tope de 10). */
const AVISO_DE_LA_BASE = 'P0001';

export async function misMarcas(perfilId: string): Promise<Marca[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('quereres').select('idea, zona, creado').eq('perfil_id', perfilId).order('creado');
  if (error) fallo('leer lo que te gustaría', error);
  return data as Marca[];
}

export async function cuantosQuierenEn(zona: string): Promise<ConteoDeIdea[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('quereres_por_zona', { p_zona: zona });
  if (error) fallo('contar lo que se quiere en la zona', error);
  return (data ?? []) as ConteoDeIdea[];
}

/** Marca una idea; quién la marca lo pone la base. Devuelve el mensaje de la base si ya hay 10. */
export async function marcarIdea(idea: string, zona: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('quereres').insert({ idea, zona });
  if (!error || error.code === YA_ESTABA) return null;
  if (error.code === AVISO_DE_LA_BASE) return error.message;
  return fallo('guardar lo que te gustaría', error);
}

export async function quitarIdea(perfilId: string, idea: string, zona: string): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('quereres').delete().match({ perfil_id: perfilId, idea, zona });
  if (error) fallo('quitar lo que te gustaría', error);
}
