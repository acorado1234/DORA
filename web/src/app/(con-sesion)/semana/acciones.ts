'use server';
/**
 * MI SEMANA (acciones): "Cambiar enlace" de "Todo en tu calendario" (s39-2).
 * La base cambia solo la clave de quien pide (auth.uid()); el enlace viejo deja de servir enseguida.
 */
import { refresh } from 'next/cache';
import { cambiarClaveCalendario } from '@/datos/calendario';
import { exigirPerfil } from '@/datos/sesion';
import { TEXTOS_TODO_EN_CALENDARIO } from '@/dominio/calendario';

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
