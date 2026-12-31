/**
 * CERRAR TARJETA (lo que comparten las acciones de la X): "Hace un mes" en Inicio y "Tu segunda vez" en
 * Mi semana. Lee la clave del formulario, la guarda en tarjetas_cerradas (solo lo propio) y refresca.
 */
import 'server-only';
import { refresh } from 'next/cache';
import { cerrarTarjeta } from '@/datos/hace-un-mes';
import { exigirPerfil } from '@/datos/sesion';
import type { TipoDeTarjeta } from '@/dominio/hace-un-mes';
import { esIdValido } from '@/dominio/ids';

export type EstadoCerrarTarjeta = { error?: string };

export async function cerrarTarjetaDelFormulario(tipo: TipoDeTarjeta, formulario: FormData): Promise<EstadoCerrarTarjeta> {
  await exigirPerfil();
  const eventoId = String(formulario.get('eventoId') ?? '');
  if (!esIdValido(eventoId)) return { error: 'No encontramos ese encuentro.' };
  try {
    await cerrarTarjeta(tipo, eventoId);
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return {};
}
