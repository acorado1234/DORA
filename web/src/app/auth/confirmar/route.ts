/**
 * CONFIRMAR: aquí vuelve la persona desde Google o desde el enlace del correo.
 * Cambia lo que trae la dirección por una sesión y la manda a /inicio, o a las ganas que
 * abrió antes de entrar (cookie dora_volver). Sin perfil, esas páginas la mandan a /bienvenida.
 *  - ?code=…              → Google o un enlace viejo (solo sirve en el mismo navegador donde se pidió).
 *  - ?token_hash=…&type=… → enlace de la plantilla de DORA (sirve en cualquier navegador).
 *  - ?error=…             → la persona canceló en Google o Google no dejó entrar.
 */
import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { crearClienteServidor } from '@/datos/supabase/servidor';
import { destinoSeguro } from '@/dominio/acceso';

async function crearSesion(parametros: URLSearchParams): Promise<boolean> {
  const codigo = parametros.get('code');
  const tokenHash = parametros.get('token_hash');
  const tipo = parametros.get('type') as EmailOtpType | null;
  const supabase = await crearClienteServidor();

  if (codigo) return !(await supabase.auth.exchangeCodeForSession(codigo)).error;
  if (tokenHash && tipo) return !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo })).error;
  return false;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const volver = destinoSeguro(request.cookies.get('dora_volver')?.value) ?? '/inicio';
  const destino = searchParams.has('error')
    ? '/entrar?error=google'
    : (await crearSesion(searchParams)) ? volver : '/entrar?error=enlace';
  return NextResponse.redirect(new URL(destino, origin));
}
