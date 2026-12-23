'use server';
/**
 * ADMIN · REVISAR (acciones): aprobar o rechazar el primer presencial de un organizador (regla de fuego 3)
 * o unas ganas en un lugar nuevo del mapa. Aprobar aprueba también el lugar; "Rechazar lugar" rechaza los dos.
 * Solo se aprueba el texto (y lo que hace falta) que estaba en pantalla: si cambió mientras se leía, se avisa y se muestra el nuevo.
 * También decide sobre un texto que cambió después de aprobado: aceptarlo o volver al que se revisó.
 * Antes de pedirlo se revisa que quien pide sea admin; la base lo vuelve a revisar.
 */
import { refresh } from 'next/cache';
import { aprobarEvento, rechazarEvento, rechazarLugar, type TextoLeido } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { aceptarTexto, volverAlTextoRevisado } from '@/datos/textos-revisados';
import { esIdValido } from '@/dominio/ids';

export type EstadoRevisar = { error?: string };

const DECISIONES = ['aprobar', 'rechazar', 'rechazar_lugar'] as const;
type Decision = (typeof DECISIONES)[number];

/** `leido` viaja aparte y no en un campo del formulario: ahí el navegador cambia los saltos de línea y el texto ya no sería igual. */
export async function revisarEventoAccion(leido: TextoLeido, _previo: EstadoRevisar, formulario: FormData): Promise<EstadoRevisar> {
  await exigirPerfil();
  if (!(await soyAdmin())) return { error: 'Esta página no está disponible.' };
  const id = String(formulario.get('eventoId') ?? '');
  const decision = formulario.get('decision');
  if (!esIdValido(id) || !DECISIONES.includes(decision as Decision)) return { error: 'No entendimos qué revisar.' };
  let esLoLeido = true;
  try {
    if (decision === 'aprobar') esLoLeido = await aprobarEvento(id, leido);
    else if (decision === 'rechazar_lugar') await rechazarLugar(id);
    else await rechazarEvento(id);
  } catch {
    return { error: 'No se pudo guardar. Puede que alguien más ya lo haya revisado: recargá la página.' };
  }
  refresh();
  return esLoLeido ? {} : { error: 'Cambió el texto o lo que hace falta mientras lo leías. Leelo otra vez.' };
}

export async function decidirTextoAccion(_previo: EstadoRevisar, formulario: FormData): Promise<EstadoRevisar> {
  await exigirPerfil();
  if (!(await soyAdmin())) return { error: 'Esta página no está disponible.' };
  const id = String(formulario.get('eventoId') ?? '');
  const cambiadoEn = String(formulario.get('cambiadoEn') ?? '');
  const decision = formulario.get('decision');
  if (!esIdValido(id) || !cambiadoEn || (decision !== 'aceptar' && decision !== 'volver')) return { error: 'No entendimos qué revisar.' };
  let decidido: boolean;
  try {
    decidido = decision === 'aceptar' ? await aceptarTexto(id, cambiadoEn) : await volverAlTextoRevisado(id);
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return decidido ? {} : { error: 'Ese texto ya no está esperando o cambió otra vez. Volvé a leerlo.' };
}
