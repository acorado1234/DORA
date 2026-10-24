/**
 * DIRECCIÓN PÚBLICA: arma el enlace completo de una página de DORA (para invitar o compartir),
 * con el dominio desde el que se está usando la app (producción o vista previa).
 */
import 'server-only';
import { headers } from 'next/headers';

export async function direccionPublica(ruta: string): Promise<string> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? '';
  const protocolo = h.get('x-forwarded-proto') ?? 'https';
  return `${protocolo}://${host}${ruta}`;
}
