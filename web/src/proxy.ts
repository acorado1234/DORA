/**
 * PROXY (antes "middleware"): corre antes de cada página.
 * 1) Renueva la sesión de Supabase.
 * 2) Chequeo rápido: si alguien sin sesión entra a una página privada, lo manda a /entrar.
 *    (Es solo un atajo: la seguridad real la ponen la base de datos y datos/sesion.ts.)
 */
import { NextResponse, type NextRequest } from 'next/server';
import { renovarSesion } from '@/datos/supabase/proxy';

const PRIVADAS = ['/inicio', '/bienvenida', '/comunidades', '/admin'];

export async function proxy(request: NextRequest) {
  const { respuesta, conectado } = await renovarSesion(request);
  const ruta = request.nextUrl.pathname;
  if (!conectado && PRIVADAS.some((p) => ruta === p || ruta.startsWith(p + '/'))) {
    return NextResponse.redirect(new URL('/entrar', request.url));
  }
  return respuesta;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|marca/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
