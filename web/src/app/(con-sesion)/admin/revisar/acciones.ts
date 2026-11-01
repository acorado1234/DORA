'use server';
/**
 * ADMIN · REVISAR (acción): aprobar o rechazar el primer presencial de un organizador (regla de fuego 3).
 * Antes de pedirlo se revisa que quien pide sea admin; la base lo vuelve a revisar.
 */
import { refresh } from 'next/cache';
import { aprobarEvento, rechazarEvento } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { esIdValido } from '@/dominio/ids';

export type EstadoRevisar = { error?: string };

export async function revisarEventoAccion(_previo: EstadoRevisar, formulario: FormData): Promise<EstadoRevisar> {
  await exigirPerfil();
  if (!(await soyAdmin())) return { error: 'Esta página no está disponible.' };
  const id = String(formulario.get('eventoId') ?? '');
  const decision = formulario.get('decision');
  if (!esIdValido(id) || (decision !== 'aprobar' && decision !== 'rechazar')) return { error: 'No entendimos qué revisar.' };
  try {
    if (decision === 'aprobar') await aprobarEvento(id);
    else await rechazarEvento(id);
  } catch {
    return { error: 'No se pudo guardar. Puede que alguien más ya lo haya revisado: recargá la página.' };
  }
  refresh();
  return {};
}
