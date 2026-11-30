/**
 * PERFILES (acceso a datos): crear y editar el perfil propio, y tu zona (tabla aparte: solo vos la ves).
 * La base vuelve a revisar todo (RLS + checks): solo podés escribir tu propia fila,
 * y la confirmación de 18+ no se puede cambiar después (no tiene permiso de update).
 */
import 'server-only';
import type { CambiosPerfil, DatosPerfil } from '@/dominio/perfiles';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

/** Código de Postgres cuando la fila ya existe (doble clic o pestaña repetida). */
const YA_EXISTE = '23505';

export async function crearPerfil(usuarioId: string, datos: DatosPerfil): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('perfiles').insert({
    id: usuarioId,
    nombre: datos.nombre,
    rol: datos.rol,
    intereses: datos.intereses,
    confirmo_mayoria_en: new Date().toISOString(),
  });
  if (error && error.code !== YA_EXISTE) fallo('crear el perfil', error);
}

export async function actualizarPerfil(usuarioId: string, cambios: CambiosPerfil): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from('perfiles')
    .update({ nombre: cambios.nombre, rol: cambios.rol, intereses: cambios.intereses })
    .eq('id', usuarioId);
  if (error) fallo('actualizar el perfil', error);
}

/** Tu zona (o null). Solo la tuya: la base no deja leer la de nadie más. */
export async function leerMiZona(usuarioId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('zonas_de_perfil').select('zona').eq('perfil_id', usuarioId).maybeSingle();
  if (error) fallo('leer tu zona', error);
  return (data as { zona: string } | null)?.zona ?? null;
}

/**
 * Guarda tu zona; con null, la quita. Sin upsert: la base solo deja insertar (perfil_id, zona)
 * y cambiar (zona, actualizado), así que primero intenta cambiarla y, si no había, la agrega.
 */
export async function guardarMiZona(usuarioId: string, zona: string | null): Promise<void> {
  const supabase = await crearClienteServidor();
  const tabla = () => supabase.from('zonas_de_perfil');
  if (!zona) {
    const { error } = await tabla().delete().eq('perfil_id', usuarioId);
    if (error) fallo('quitar tu zona', error);
    return;
  }
  const { data, error } = await tabla().update({ zona, actualizado: new Date().toISOString() }).eq('perfil_id', usuarioId).select('perfil_id');
  if (error) fallo('guardar tu zona', error);
  if (data.length > 0) return;
  const { error: alAgregar } = await tabla().insert({ perfil_id: usuarioId, zona });
  if (alAgregar) fallo('guardar tu zona', alAgregar);
}
