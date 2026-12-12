/**
 * TE AVISAMOS (datos, s24-2): guardar el permiso de este teléfono para recibir avisos.
 * La base decide que cada quien solo toca las suyas (tabla suscripciones_aviso, s24-1).
 */
import 'server-only';
import type { SuscripcionDelTelefono } from '@/dominio/te-avisamos';
import { fallo } from './fallo';
import { crearClienteServidor } from './supabase/servidor';

const YA_ESTABA = '23505';

/** Guarda la suscripción de este teléfono. Si ya estaba, no pasa nada. */
export async function guardarSuscripcion(s: SuscripcionDelTelefono): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('suscripciones_aviso').insert({ endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
  if (error && error.code !== YA_ESTABA) fallo('guardarSuscripcion', error);
}

