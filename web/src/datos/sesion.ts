/**
 * SESIÓN Y PERFIL (capa de acceso a datos): la única puerta para saber quién está
 * conectado y cuál es su perfil. Las páginas nunca leen cookies por su cuenta.
 */
import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE_DESTINO, destinoSeguro, opcionesCookieDeUnaHora } from '@/dominio/acceso';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

/** `foto`: la de su cuenta de Google, si entró con Google (DORA no guarda fotos de perfil). */
export type Usuario = { id: string; correo: string | null; foto: string | null };

export type Perfil = {
  id: string;
  nombre: string;
  rol: string;
  intereses: string[];
  institucionId: string | null;
  esAdulto: boolean;  // confirmó que es mayor de 18; si no, es estudiante de su institución
};

/** Quién está conectado, o null. Verifica la firma del token (no confía en la cookie a ciegas). */
export async function obtenerUsuario(): Promise<Usuario | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, correo: typeof claims.email === 'string' ? claims.email : null, foto: fotoDeLaCuenta(claims.user_metadata) };
}

/** Google deja la foto en `avatar_url` (o `picture`); solo se acepta una dirección https o de la propia app. */
function fotoDeLaCuenta(metadatos: unknown): string | null {
  const m = (metadatos ?? {}) as Record<string, unknown>;
  const foto = m.avatar_url ?? m.picture;
  return typeof foto === 'string' && /^(https:\/\/|\/)/.test(foto) ? foto : null;
}

export async function obtenerPerfil(usuarioId: string): Promise<Perfil | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, rol, intereses, institucion_id, confirmo_mayoria_en')
    .eq('id', usuarioId)
    .maybeSingle();
  if (error) fallo('leer el perfil', error);
  if (!data) return null;
  return { id: data.id, nombre: data.nombre, rol: data.rol, intereses: data.intereses ?? [], institucionId: data.institucion_id, esAdulto: data.confirmo_mayoria_en !== null };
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

/* ===== Volver a donde estaba después de entrar (unas ganas o una comunidad abiertas por un enlace) ===== */

/** Solo desde una acción o una ruta (las páginas no escriben cookies). Dura una hora. */
export async function guardarDestino(ruta: string): Promise<void> {
  const destino = destinoSeguro(ruta);
  if (!destino) return;
  (await cookies()).set(COOKIE_DESTINO, destino, opcionesCookieDeUnaHora(process.env.NODE_ENV === 'production'));
}

export async function leerDestino(): Promise<string | null> {
  return destinoSeguro((await cookies()).get(COOKIE_DESTINO)?.value);
}

export async function borrarDestino(): Promise<void> {
  (await cookies()).delete(COOKIE_DESTINO);
}
