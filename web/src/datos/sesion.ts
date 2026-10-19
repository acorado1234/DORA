/**
 * SESIÓN Y PERFIL (capa de acceso a datos): la única puerta para saber quién está
 * conectado y cuál es su perfil. Las páginas nunca leen cookies por su cuenta.
 */
import 'server-only';
import { redirect } from 'next/navigation';
import { crearClienteServidor } from './supabase/servidor';

export type Usuario = { id: string; correo: string | null };

export type Perfil = {
  id: string;
  nombre: string;
  rol: string;
  intereses: string[];
  institucionId: string | null;
};

/** Quién está conectado, o null. Verifica la firma del token (no confía en la cookie a ciegas). */
export async function obtenerUsuario(): Promise<Usuario | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, correo: typeof claims.email === 'string' ? claims.email : null };
}

export async function obtenerPerfil(usuarioId: string): Promise<Perfil | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, rol, intereses, institucion_id')
    .eq('id', usuarioId)
    .maybeSingle();
  if (error) throw new Error('No se pudo leer el perfil: ' + error.message);
  if (!data) return null;
  return { id: data.id, nombre: data.nombre, rol: data.rol, intereses: data.intereses ?? [], institucionId: data.institucion_id };
}

/** Para páginas que exigen sesión: si no hay, manda a /entrar. */
export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect('/entrar');
  return usuario;
}

/** Para páginas que exigen perfil completo: si falta, manda a /bienvenida. */
export async function exigirPerfil(): Promise<{ usuario: Usuario; perfil: Perfil }> {
  const usuario = await exigirUsuario();
  const perfil = await obtenerPerfil(usuario.id);
  if (!perfil) redirect('/bienvenida');
  return { usuario, perfil };
}
