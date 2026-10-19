'use server';
/**
 * ENTRAR (acción): manda un enlace mágico al correo. Sin contraseñas que olvidar.
 * Si la persona es nueva, Supabase crea su cuenta al confirmar el enlace.
 */
import { headers } from 'next/headers';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { crearClienteServidor } from '@/datos/supabase/servidor';

export type EstadoEntrar = { estado: 'inicial' | 'enviado' | 'error'; mensaje?: string; correo?: string };

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function enviarEnlace(_previo: EstadoEntrar, formulario: FormData): Promise<EstadoEntrar> {
  const correo = String(formulario.get('correo') ?? '').trim().toLowerCase();
  if (!CORREO_VALIDO.test(correo)) return { estado: 'error', mensaje: 'Revisá tu correo: parece incompleto.', correo };
  if (!leerConfigSupabase()) return { estado: 'error', mensaje: 'La base de datos todavía no está conectada.', correo };

  const origen = (await headers()).get('origin') ?? '';
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithOtp({
    email: correo,
    options: { emailRedirectTo: `${origen}/auth/confirmar`, shouldCreateUser: true },
  });
  if (error) {
    const muchos = error.status === 429 || /rate/i.test(error.message);
    return { estado: 'error', mensaje: muchos ? 'Pediste varios enlaces seguidos. Esperá un minuto y probá de nuevo.' : 'No pudimos mandar el enlace. Probá otra vez.', correo };
  }
  return { estado: 'enviado', correo };
}
