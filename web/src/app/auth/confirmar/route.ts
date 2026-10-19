/**
 * CONFIRMAR ENLACE: a esta ruta llega la persona desde el correo.
 * Cambia el código del enlace por una sesión y la manda a /inicio
 * (que a su vez la manda a /bienvenida si todavía no tiene perfil).
 */
import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { crearClienteServidor } from '@/datos/supabase/servidor';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const codigo = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const tipo = searchParams.get('type') as EmailOtpType | null;
  const supabase = await crearClienteServidor();

  let fallo = true;
  if (codigo) {
    fallo = Boolean((await supabase.auth.exchangeCodeForSession(codigo)).error);
  } else if (tokenHash && tipo) {
    fallo = Boolean((await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo })).error);
  }

  return NextResponse.redirect(new URL(fallo ? '/entrar?error=enlace' : '/inicio', origin));
}
