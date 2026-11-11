/**
 * AVISOS (acceso a datos): los avisos de quien está conectado. La base solo entrega los suyos
 * y solo deja marcarlos como leídos (RLS). Aquí solo se pide y se traduce.
 */
import 'server-only';
import { nombreConInicial } from '@/dominio/llegadas';
import { crearClienteServidor } from './supabase/servidor';

export type Aviso = {
  id: string; tipo: string; eventoId: string; titulo: string; creado: Date; leido: boolean; quien: string | null;
  iniciaEn: Date | null; cancelado: boolean;
};

function fallo(que: string, error: { message: string }): never {
  throw new Error(`No se pudo ${que}: ${error.message}`);
}

export async function contarSinLeer(): Promise<number> {
  const supabase = await crearClienteServidor();
  const { count, error } = await supabase.from('avisos').select('id', { count: 'exact', head: true }).is('leido_en', null);
  if (error) return 0;
  return count ?? 0;
}

/** Los más nuevos primero, con el nombre de sus ganas. */
export async function misAvisos(limite = 40): Promise<Aviso[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('avisos').select('id, tipo, evento_id, creado, leido_en, eventos(titulo, inicia_en, cancelado), perfiles!sobre_perfil(nombre)')
    .order('creado', { ascending: false }).limit(limite);
  if (error) fallo('leer tus avisos', error);
  type Uno<T> = T | T[] | null;
  type F = { id: string; tipo: string; evento_id: string; creado: string; leido_en: string | null; eventos: Uno<{ titulo: string; inicia_en: string; cancelado: boolean }>; perfiles: Uno<{ nombre: string }> };
  return (data as F[]).map((f) => {
    const ev = Array.isArray(f.eventos) ? f.eventos[0] : f.eventos;
    const sobre = Array.isArray(f.perfiles) ? f.perfiles[0] : f.perfiles;
    return {
      id: f.id, tipo: f.tipo, eventoId: f.evento_id, titulo: ev?.titulo ?? 'unas ganas', creado: new Date(f.creado), leido: f.leido_en !== null,
      quien: sobre ? nombreConInicial(sobre.nombre) : null,
      iniciaEn: ev ? new Date(ev.inicia_en) : null, cancelado: ev?.cancelado ?? false,
    };
  });
}

export async function marcarTodosLeidos(): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('avisos').update({ leido_en: new Date().toISOString() }).is('leido_en', null);
  if (error) fallo('marcar tus avisos', error);
}

/**
 * Respaldo del despertador: pide el "¿Seguís yendo?" de los presenciales de mañana.
 * La base no repite avisos; si falla, Mi semana se muestra igual.
 */
export async function pedirConfirmaciones(): Promise<void> {
  const supabase = await crearClienteServidor();
  await supabase.rpc('pedir_confirmaciones');
}
