/**
 * PERFILES (acceso a datos): crear y editar el perfil propio, tu zona (tabla aparte: solo vos la ves)
 * y los números del perfil (encuentros, comunidades, gente conocida en persona).
 * La base vuelve a revisar todo (RLS + checks): solo podés escribir tu propia fila,
 * y la confirmación de 18+ no se puede cambiar después (no tiene permiso de update).
 */
import 'server-only';
import type { NumerosDePerfil } from '@/dominio/numeros-perfil';
import { primerNombre, type CambiosPerfil, type DatosPerfil } from '@/dominio/perfiles';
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

type FilaNumeros = { encuentros: number | null; comunidades: number | null; personas: number | null; semanas_con_salida: number | null };

/**
 * Números del perfil (s17-1) desde numeros_de_perfil(): la base ya cuenta solo llegadas verificadas
 * y manda null en cada cifra menor que 3. Aquí un null se vuelve 0 para que dominio lo esconda igual.
 */
export async function leerNumerosDePerfil(perfilId: string): Promise<NumerosDePerfil> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc('numeros_de_perfil', { p_perfil: perfilId });
  const fila = ((data ?? []) as FilaNumeros[])[0];
  return {
    encuentros: fila?.encuentros ?? 0,
    comunidades: fila?.comunidades ?? 0,
    personas: fila?.personas ?? 0,
    semanasConSalida: fila?.semanas_con_salida ?? 0,
  };
}

export type PerfilDeOtraPersona = { nombre: string; esAdulto: boolean; intereses: string[]; frase: string | null };

/** Lo que se muestra de otra persona en su tarjeta: su primer nombre (nunca el completo), si confirmó 18+, sus intereses y su frase. Si no existe, null. */
export async function leerPerfilDeOtraPersona(perfilId: string): Promise<PerfilDeOtraPersona | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('perfiles').select('nombre, confirmo_mayoria_en, intereses, frase').eq('id', perfilId).maybeSingle();
  if (error) fallo('leer el perfil', error);
  if (!data) return null;
  const esAdulto = data.confirmo_mayoria_en !== null;
  return { nombre: primerNombre(data.nombre), esAdulto, intereses: esAdulto ? data.intereses ?? [] : [], frase: esAdulto ? data.frase : null };
}
