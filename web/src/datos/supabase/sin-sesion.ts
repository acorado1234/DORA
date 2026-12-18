/**
 * CLIENTE DE SUPABASE SIN SESIÓN: para trabajo del servidor que no es de ninguna persona (mandar avisos).
 * Usa la misma llave pública que el navegador, nunca la service_role: puede lo mismo que alguien sin cuenta.
 */
import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { exigirConfigSupabase } from './config';

export function crearClienteSinSesion() {
  const { url, clave } = exigirConfigSupabase();
  return createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}
