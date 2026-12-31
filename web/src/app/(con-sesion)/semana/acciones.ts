'use server';
/**
 * MI SEMANA (acciones): "Cambiar enlace" de "Todo en tu calendario" (s39-2).
 * La base cambia solo la clave de quien pide (auth.uid()); el enlace viejo deja de servir enseguida.
 * "Tu segunda vez" (s78-2): la X la cierra para mi primera llegada (tarjetas_cerradas).
 */
import { refresh } from 'next/cache';
import { cambiarClaveCalendario } from '@/datos/calendario';
import { exigirPerfil } from '@/datos/sesion';
import { TEXTOS_TODO_EN_CALENDARIO } from '@/dominio/calendario';
import { cerrarTarjetaDelFormulario, type EstadoCerrarTarjeta } from '../cerrar-tarjeta';

export type EstadoCambiarEnlace = { mensaje?: string; error?: string };

export async function cambiarEnlaceCalendarioAccion(): Promise<EstadoCambiarEnlace> {
  await exigirPerfil();
  try {
    await cambiarClaveCalendario();
  } catch {
    return { error: TEXTOS_TODO_EN_CALENDARIO.error };
  }
  refresh();
  return { mensaje: TEXTOS_TODO_EN_CALENDARIO.cambiado };
}

export type { EstadoCerrarTarjeta };

/** "Tu segunda vez" → la X ("Ahora no"): no volver a mostrarla para esa primera llegada. */
export async function cerrarSegundaVezAccion(_previo: EstadoCerrarTarjeta, formulario: FormData): Promise<EstadoCerrarTarjeta> {
  return cerrarTarjetaDelFormulario('segunda_vez', formulario);
}
