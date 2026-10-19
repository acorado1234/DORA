/**
 * SALIR: cierra la sesión y vuelve a la portada. Solo por POST (un formulario),
 * para que ningún enlace externo pueda sacarte de tu cuenta.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { crearClienteServidor } from '@/datos/supabase/servidor';

export async function POST(request: NextRequest) {
  if (leerConfigSupabase()) await (await crearClienteServidor()).auth.signOut();
  return NextResponse.redirect(new URL('/', request.nextUrl.origin), { status: 303 });
}
