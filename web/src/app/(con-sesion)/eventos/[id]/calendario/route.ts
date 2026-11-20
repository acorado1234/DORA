/**
 * GUARDAR EN MI CALENDARIO: baja el encuentro como .ics (con aviso 2 horas antes).
 * Solo con sesión, solo quien está apuntada u organiza y solo si ya se armó; si no, 404
 * (no se dice si las ganas existen). El archivo nunca lleva seña, punto de encuentro ni nombres.
 */
import { NextResponse } from 'next/server';
import { direccionPublica } from '@/datos/direccion';
import { estoyApuntada, obtenerEvento } from '@/datos/eventos';
import { obtenerLugar } from '@/datos/lugares';
import { obtenerPerfil, obtenerUsuario } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { armarIcs, nombreArchivoIcs, puedeGuardarEnCalendario } from '@/dominio/calendario';
import { esIdValido } from '@/dominio/ids';

function noEncontrado() {
  return new NextResponse('No encontrado', { status: 404 });
}

export async function GET(_pedido: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!leerConfigSupabase() || !esIdValido(id)) return noEncontrado();
  const usuario = await obtenerUsuario();
  const perfil = usuario ? await obtenerPerfil(usuario.id) : null;
  if (!perfil) return noEncontrado();
  const evento = await obtenerEvento(id);
  if (!evento) return noEncontrado();
  const publicado = evento.revision === 'no_requiere' || evento.revision === 'aprobada';
  const apuntada = evento.organizadorId === perfil.id || (await estoyApuntada(evento.id, perfil.id));
  if (!publicado || !puedeGuardarEnCalendario(evento, apuntada)) return noEncontrado();

  const [lugar, enlace] = await Promise.all([
    evento.lugarId ? obtenerLugar(evento.lugarId) : Promise.resolve(null),
    direccionPublica(`/eventos/${evento.id}`),
  ]);
  return new NextResponse(armarIcs(evento, lugar, enlace), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nombreArchivoIcs(evento.id)}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
