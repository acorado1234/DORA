/**
 * SESIÓN EN EL PROXY: corre antes de cada página, renueva la sesión si venció
 * y devuelve las cookies actualizadas. También dice si hay alguien conectado.
 */
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { leerConfigSupabase } from './config';

export async function renovarSesion(request: NextRequest): Promise<{ respuesta: NextResponse; conectado: boolean }> {
  let respuesta = NextResponse.next({ request });
  const config = leerConfigSupabase();
  if (!config) return { respuesta, conectado: false };

  const supabase = createServerClient(config.url, config.clave, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesNuevas, encabezados) {
        for (const { name, value } of cookiesNuevas) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of cookiesNuevas) respuesta.cookies.set(name, value, options);
        for (const [clave, valor] of Object.entries(encabezados ?? {})) respuesta.headers.set(clave, valor);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  return { respuesta, conectado: Boolean(data?.claims?.sub) };
}
