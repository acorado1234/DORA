/**
 * PROXY (antes "middleware"): corre antes de cada página.
 * 1) Renueva la sesión de Supabase.
 * 2) Chequeo rápido: si alguien sin sesión entra a una página privada, lo manda a /entrar.
 *    Si venía por un enlace a una comunidad o a armar unas ganas nuevas, guarda adónde volver después de entrar.
 *    La página de una comunidad sí se abre sin cuenta: muestra su vista previa para compartir.
 *    (Es solo un atajo: la seguridad real la ponen la base de datos y datos/sesion.ts.)
 */
import { NextResponse, type NextRequest } from 'next/server';
import { renovarSesion } from '@/datos/supabase/proxy';
import { COOKIE_DESTINO, destinoSeguro, entrarPara, esVistaPreviaDeComunidad, opcionesCookieDestino } from '@/dominio/acceso';

const PRIVADAS = ['/inicio', '/bienvenida', '/comunidades', '/ganas', '/admin'];

export async function proxy(request: NextRequest) {
  const { respuesta, conectado } = await renovarSesion(request);
  const ruta = request.nextUrl.pathname;
  if (!conectado && !esVistaPreviaDeComunidad(ruta) && PRIVADAS.some((p) => ruta === p || ruta.startsWith(p + '/'))) {
    const destino = destinoSeguro(ruta + request.nextUrl.search);
    if (!destino) return NextResponse.redirect(new URL('/entrar', request.url));
    const aEntrar = NextResponse.redirect(new URL(entrarPara(destino), request.url));
    aEntrar.cookies.set(COOKIE_DESTINO, destino, opcionesCookieDestino(process.env.NODE_ENV === 'production'));
    return aEntrar;
  }
  return respuesta;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|marca/|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
