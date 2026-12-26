/**
 * PANTALLA DEL TALLER · DATOS (s70-2): GET /taller/CODIGO/pantalla/datos, lo que la pantalla del proyector lee cada 10 s.
 * Pública y de solo lectura: { pantalla } con números y el título de las ganas (nunca personas), o { pantalla: null }
 * si el taller ya no está activo. Si la base no responde, 503 y la pantalla deja lo último con "Esperando…".
 */
import { pantallaDelTaller } from '@/datos/talleres';

const SIN_GUARDAR = { 'Cache-Control': 'no-store' };

export async function GET(_pedido: Request, { params }: { params: Promise<{ codigo: string }> }): Promise<Response> {
  const { codigo } = await params;
  const pantalla = await pantallaDelTaller(codigo);
  if (pantalla === 'error') return Response.json({ error: 'sin base' }, { status: 503, headers: SIN_GUARDAR });
  return Response.json({ pantalla }, { headers: SIN_GUARDAR });
}
