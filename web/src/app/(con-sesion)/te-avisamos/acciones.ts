'use server';
/**
 * TE AVISAMOS (acciones, s24-2): el teléfono manda su suscripción y aquí se revisa con dominio/
 * antes de guardarla vía datos/. Sin sesión, no se guarda nada.
 */
import { guardarSuscripcion } from '@/datos/te-avisamos';
import { obtenerUsuario } from '@/datos/sesion';
import { esSuscripcionValida, type SuscripcionDelTelefono } from '@/dominio/te-avisamos';

export type ResultadoAviso = { ok: true } | { ok: false; mensaje: string };

const NO_SE_PUDO = 'No se pudo activar el aviso. Probá de nuevo.';

export async function activarAvisos(s: SuscripcionDelTelefono): Promise<ResultadoAviso> {
  if (!(await obtenerUsuario())) return { ok: false, mensaje: 'Entrá a DORA para recibir avisos.' };
  if (!esSuscripcionValida(s)) return { ok: false, mensaje: NO_SE_PUDO };
  try {
    await guardarSuscripcion(s);
    return { ok: true };
  } catch {
    return { ok: false, mensaje: NO_SE_PUDO };
  }
}

