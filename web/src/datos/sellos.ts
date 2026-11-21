/**
 * SELLOS (datos): "Tus sellos" de la persona con sesión (s28-1). Lee solo `llegadas` que ya existen,
 * con el título, la fecha y el lugar de esas ganas. La base (RLS) ya limita qué llegadas se ven;
 * además se filtra por la persona, así nunca aparecen las de otra. Las reglas viven en `dominio/sellos.ts`.
 */
import 'server-only';
import { armarSellos, type Sello } from '@/dominio/sellos';
import { unido, type Unido } from './eventos';
import { crearClienteServidor } from './supabase/servidor';

type Fila = {
  evento_id: string; verificada: boolean;
  eventos: Unido<{ titulo: string; inicia_en: string; lugares: Unido<{ nombre: string }> }>;
};

export async function misSellos(perfilId: string): Promise<Sello[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('llegadas').select('evento_id, verificada, eventos(titulo, inicia_en, lugares(nombre))')
    .eq('perfil_id', perfilId);
  if (error || !data) return [];
  const llegadas = (data as Fila[]).flatMap((f) => {
    const e = unido(f.eventos);
    if (!e) return [];
    return [{ eventoId: f.evento_id, titulo: e.titulo, lugar: unido(e.lugares)?.nombre ?? null, iniciaEn: new Date(e.inicia_en), verificada: f.verificada }];
  });
  return armarSellos(llegadas);
}
