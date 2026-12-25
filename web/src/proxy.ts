/**
 * PROXY (antes "middleware"): corre antes de cada página.
 * 1) Renueva la sesión de Supabase.
 * 2) Chequeo rápido: si alguien sin sesión entra a una página privada, lo manda a /entrar.
 *    Si venía a crear una comunidad, guarda adónde volver después de entrar. Las ganas nuevas no se guardan aquí:
 *    Next precarga ese botón y no se distingue de un toque, así que las guarda /entrar (destinoAlEntrar).
 *    La página de una comunidad sí se abre sin cuenta: muestra su vista previa para compartir.
 *    (Es solo un atajo: la seguridad real la ponen la base de datos y datos/sesion.ts.)
 * 3) Si alguien sin sesión llega con ?de=tiktok (bio o video) o por /taller/CODIGO, recuerda de dónde viene para contarlo al crear su perfil.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { renovarSesion } from '@/datos/supabase/proxy';
import { COOKIE_DESTINO, destinoSeguro, entrarPara, esGanasNuevas, esVistaPreviaDeComunidad, opcionesCookieDeUnaHora } from '@/dominio/acceso';
import { COOKIE_ORIGEN, origenDeLaVisita } from '@/dominio/origen';
import { codigoDeLaRuta, valorDeTallerEnCookie } from '@/dominio/talleres';

const PRIVADAS = ['/inicio', '/bienvenida', '/comunidades', '/ganas', '/admin'];

export async function proxy(request: NextRequest) {
  const { respuesta, conectado } = await renovarSesion(request);
  const ruta = request.nextUrl.pathname;
  if (!conectado && !esVistaPreviaDeComunidad(ruta) && PRIVADAS.some((p) => ruta === p || ruta.startsWith(p + '/'))) {
    const destino = destinoSeguro(ruta + request.nextUrl.search);
    if (!destino) return NextResponse.redirect(new URL('/entrar', request.url));
    const aEntrar = NextResponse.redirect(new URL(entrarPara(destino), request.url));
    if (!esGanasNuevas(destino)) aEntrar.cookies.set(COOKIE_DESTINO, destino, opcionesCookieDeUnaHora(process.env.NODE_ENV === 'production'));
    return aEntrar;
  }
  if (!conectado) recordarOrigen(respuesta, ruta, request.nextUrl.searchParams.get('de'));
  return respuesta;
}

/** Guarda una hora de dónde viene la visita: el código de su taller o el ?de= de la bio o el video. */
function recordarOrigen(respuesta: NextResponse, ruta: string, de: string | null) {
  const taller = codigoDeLaRuta(ruta);
  const origen = taller ? valorDeTallerEnCookie(taller) : origenDeLaVisita(ruta, de);
  if (origen) respuesta.cookies.set(COOKIE_ORIGEN, origen, opcionesCookieDeUnaHora(process.env.NODE_ENV === 'production'));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|marca/|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
