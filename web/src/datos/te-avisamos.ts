/**
 * TE AVISAMOS (datos, s24-2): guardar el permiso de este teléfono para recibir avisos.
 * La base decide que cada quien solo toca las suyas (tabla suscripciones_aviso, s24-1).
 * Y la huella del secreto de envío (s24-4), que solo guarda un admin. Mandar los avisos vive en mandar-avisos.ts.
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

/** Guarda la huella con que la base reconoce al servidor (la anterior deja de servir). false si la base dijo que no. */
export async function guardarHuellaDeEnvio(huella: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc('guardar_huella_de_envio', { p_huella: huella });
  return !error;
}
