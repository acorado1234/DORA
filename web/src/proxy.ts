/**
 * PROXY (antes "middleware"): corre antes de cada página.
 * 1) Renueva la sesión de Supabase.
 * 2) Chequeo rápido: si alguien sin sesión entra a una página privada, lo manda a /entrar.
 *    Si venía a crear una comunidad, guarda adónde volver después de entrar. Las ganas nuevas no se guardan aquí:
 *    Next precarga ese botón y no se distingue de un toque, así que las guarda /entrar (destinoAlEntrar).
 *    La página de una comunidad sí se abre sin cuenta: muestra su vista previa para compartir.
 *    (Es solo un atajo: la seguridad real la ponen la base de datos y datos/sesion.ts.)
 * 3) Si alguien sin sesión llega con ?de=tiktok (bio o video), recuerda de dónde viene para contarlo al crear su perfil.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { renovarSesion } from '@/datos/supabase/proxy';
import { COOKIE_DESTINO, destinoSeguro, entrarPara, esVistaPreviaDeComunidad, GANAS_NUEVAS, opcionesCookieDeUnaHora } from '@/dominio/acceso';
import { COOKIE_ORIGEN, origenDeLaVisita } from '@/dominio/origen';

const PRIVADAS = ['/inicio', '/bienvenida', '/comunidades', '/ganas', '/admin'];

export async function proxy(request: NextRequest) {
  const { respuesta, conectado } = await renovarSesion(request);
  const ruta = request.nextUrl.pathname;
  if (!conectado && !esVistaPreviaDeComunidad(ruta) && PRIVADAS.some((p) => ruta === p || ruta.startsWith(p + '/'))) {
    const destino = destinoSeguro(ruta + request.nextUrl.search);
    if (!destino) return NextResponse.redirect(new URL('/entrar', request.url));
    const aEntrar = NextResponse.redirect(new URL(entrarPara(destino), request.url));
    if (destino !== GANAS_NUEVAS) aEntrar.cookies.set(COOKIE_DESTINO, destino, opcionesCookieDeUnaHora(process.env.NODE_ENV === 'production'));
    return aEntrar;
  }
  const origen = conectado ? null : origenDeLaVisita(ruta, request.nextUrl.searchParams.get('de'));
  if (origen) respuesta.cookies.set(COOKIE_ORIGEN, origen, opcionesCookieDeUnaHora(process.env.NODE_ENV === 'production'));
  return respuesta;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|marca/|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
