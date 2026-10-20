/**
 * PERFILES (acceso a datos): crear y editar el perfil propio.
 * La base vuelve a revisar todo (RLS + checks): solo podés escribir tu propia fila,
 * y la confirmación de 18+ no se puede cambiar después (no tiene permiso de update).
 */
import 'server-only';
import type { CambiosPerfil, DatosPerfil } from '@/dominio/perfiles';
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
  if (error && error.code !== YA_EXISTE) throw new Error('No se pudo crear el perfil: ' + error.message);
}

export async function actualizarPerfil(usuarioId: string, cambios: CambiosPerfil): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from('perfiles')
    .update({ nombre: cambios.nombre, rol: cambios.rol, intereses: cambios.intereses })
    .eq('id', usuarioId);
  if (error) throw new Error('No se pudo actualizar el perfil: ' + error.message);
}
