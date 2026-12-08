/**
 * TODO EN TU CALENDARIO (s39-1): /calendario/<clave>.ics, el calendario al que se suscribe el teléfono.
 * Sin sesión: la clave secreta es la llave. Trae los encuentros armados de su dueña (aviso 1 hora antes;
 * los cancelados, tachados). Clave inválida o vieja = 404, sin decir por qué.
 * Nunca lleva seña, punto de encuentro ni quiénes van (eso lo garantiza la base).
 */
import { NextResponse } from 'next/server';
import { encuentrosDeLaClave } from '@/datos/calendario';
import { direccionPublica } from '@/datos/direccion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { armarCalendario, claveDeLaRuta } from '@/dominio/calendario';

function noEncontrado() {
  return new NextResponse('No encontrado', { status: 404 });
}

export async function GET(_pedido: Request, { params }: { params: Promise<{ clave: string }> }) {
  const clave = claveDeLaRuta((await params).clave);
  if (!leerConfigSupabase() || !clave) return noEncontrado();
  const encuentros = await encuentrosDeLaClave(clave);
  if (!encuentros) return noEncontrado();

  const enlaces = await Promise.all(encuentros.map(({ evento }) => direccionPublica(`/eventos/${evento.id}`)));
  const calendario = armarCalendario(encuentros.map((e, i) => ({ ...e, enlace: enlaces[i] })));
  return new NextResponse(calendario, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="dora.ics"',
      'Cache-Control': 'private, no-store',
    },
  });
}
