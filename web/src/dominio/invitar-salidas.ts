/**
 * INVITAR A SUBIR SALIDAS (reglas de s26-3): que nadie tenga un perfil pobre, sin trabar a nadie.
 * Al final del perfil en 1 minuto hay un paso opcional (app/bienvenida/salidas) con "Después" siempre visible;
 * quien llegó por un enlace (unas ganas, una comunidad) va directo a eso y no ve el paso.
 * Con 0 salidas, una tarjeta suave en el perfil propio y en Mi semana: máximo una vez por semana
 * (de Guatemala, de lunes a domingo); si la cierra, no vuelve esa semana. Nunca avisos al teléfono.
 * La tarjeta es componentes/perfil/InvitarASubirSalidas.tsx (recuerda en el teléfono cuándo se cerró).
 */
import { DESFASE_GUATEMALA_MS } from './calendario';

const DIA_MS = 86_400_000;

export const TEXTOS_INVITAR_SALIDAS = {
  pasoTitulo: 'Subí lo que ya hiciste',
  pasoDetalle: 'Tus salidas de antes, con o sin DORA. Así tu perfil cuenta quién sos.',
  pasoDespues: 'Después',
  tarjetaTitulo: 'Tu perfil se ve mejor con lo que ya hiciste',
  tarjetaBoton: 'Subir mis salidas',
  tarjetaCerrar: 'Ahora no',
} as const;

/** El paso opcional al terminar el perfil por primera vez. */
export const RUTA_PASO_SALIDAS = '/bienvenida/salidas';

/** Al crear el perfil: si venía por un enlace, a ese enlace; si no, al paso opcional de Mis salidas. */
export function destinoAlTerminarPerfil(destino: string | null): string {
  return destino ?? RUTA_PASO_SALIDAS;
}

export type InvitacionSalidas = { salidas: number; cerradaEn: Date | null };

/** AAAA-MM-DD del lunes de esa semana en Guatemala (la semana cambia el lunes a medianoche de Guatemala). */
export function lunesEnGuatemala(fecha: Date): string {
  const local = new Date(fecha.getTime() + DESFASE_GUATEMALA_MS);
  const diasDesdeLunes = (local.getUTCDay() + 6) % 7;
  return new Date(local.getTime() - diasDesdeLunes * DIA_MS).toISOString().slice(0, 10);
}

/** La tarjeta sale solo con 0 salidas y si no la cerró en esta misma semana. */
export function debeInvitarASubirSalidas(p: InvitacionSalidas, ahora: Date = new Date()): boolean {
  if (p.salidas > 0) return false;
  if (!p.cerradaEn) return true;
  return lunesEnGuatemala(p.cerradaEn) !== lunesEnGuatemala(ahora);
}
