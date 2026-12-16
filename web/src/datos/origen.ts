/**
 * DE DÓNDE LLEGAN (acceso a datos): anota por qué enlace llegó una persona al crear su perfil
 * y le da a un admin los conteos. La base no deja leer ni cambiar lo anotado.
 */
import 'server-only';
import { cookies } from 'next/headers';
import { COOKIE_ORIGEN, leerOrigen, type ConteosDeOrigen, type Origen } from '@/dominio/origen';
import { crearClienteServidor } from './supabase/servidor';

/**
 * Anota el origen de un perfil recién creado y borra la cookie. Solo desde una acción.
 * Si falla, no se frena a la persona: se pierde un conteo, no su cuenta.
 */
export async function anotarOrigen(usuarioId: string): Promise<void> {
  const almacen = await cookies();
  const origen = leerOrigen(almacen.get(COOKIE_ORIGEN)?.value);
  if (!origen) return;
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('origen_de_perfil').insert({ perfil_id: usuarioId, llego_de: origen });
  if (error) console.error(`No se pudo anotar el origen: ${error.message}`);
  almacen.delete(COOKIE_ORIGEN);
}

/** Cuántas personas llegaron por ese enlace en 30 días y hasta dónde siguieron, o null si la base no lo entrega. */
export async function conteosDeOrigen(origen: Origen): Promise<ConteosDeOrigen | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc('llegaron_por', { p_origen: origen });
  const f = (data as { perfiles: number; se_sumaron: number; llegaron: number }[] | null)?.[0];
  if (error || !f) return null;
  return { perfiles: f.perfiles, seSumaron: f.se_sumaron, llegaron: f.llegaron };
}
