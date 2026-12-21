/**
 * MANDAR AVISOS (acceso a datos, s24-4): toma de la base los avisos que faltan y los manda al teléfono (Web Push).
 * Qué sale lo decide dominio/mandar-avisos.ts. La base solo responde con el secreto que nace de VAPID_PRIVATE_KEY.
 * Sin las dos claves en Vercel (ad08) no hace nada. Nunca lanza un error ni escribe claves o teléfonos en los registros.
 */
import 'server-only';
import { after } from 'next/server';
import webpush from 'web-push';
import { secretoDeEnvio, type ClavesDeAviso } from '@/dominio/claves-aviso';
import {
  esServicioDeAvisos, mandarTanda, resultadoDeRespuesta, type AvisoPorMandar, type Envio, type MensajeAlTelefono, type ResultadoTelefono,
} from '@/dominio/mandar-avisos';
import type { SuscripcionDelTelefono } from '@/dominio/te-avisamos';
import { leerConfigSupabase } from './supabase/config';
import { crearClienteSinSesion } from './supabase/sin-sesion';

/** Con quién hablan Google o Apple si algo anda mal con los avisos (lo pide el estándar). */
const CONTACTO = 'https://dora-eight-sable.vercel.app/soporte';
const ESPERA_MAXIMA_MS = 8_000;
const VIDA_MAXIMA_S = 12 * 3_600;

function leerClaves(): ClavesDeAviso | null {
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privada = process.env.VAPID_PRIVATE_KEY?.trim();
  return publica && privada ? { publica, privada } : null;
}

/** ¿Ya están las dos claves en Vercel? (Solo sí o no.) */
export const hayClavesDeAviso = (): boolean => leerClaves() !== null;

type Fila = {
  aviso_id: string; perfil_id: string; tipo: string; evento_id: string; titulo: string; inicia_en: string;
  es_estudiante: boolean; es_de_su_institucion: boolean; enviados_hoy: number; suscripciones: SuscripcionDelTelefono[] | null;
};

const aAviso = (f: Fila): AvisoPorMandar => ({
  id: f.aviso_id, perfilId: f.perfil_id, tipo: f.tipo, eventoId: f.evento_id, titulo: f.titulo, iniciaEn: new Date(f.inicia_en),
  esEstudiante: f.es_estudiante, esDeSuInstitucion: f.es_de_su_institucion, enviadosHoy: f.enviados_hoy, telefonos: f.suscripciones ?? [],
});

/** Si el teléfono está apagado, el aviso espera hasta que empiece el encuentro (12 h como mucho). */
function segundosDeVida(iniciaEn: Date): number {
  return Math.min(VIDA_MAXIMA_S, Math.max(0, Math.floor((iniciaEn.getTime() - Date.now()) / 1000)));
}

async function mandarPush(claves: ClavesDeAviso, t: SuscripcionDelTelefono, mensaje: MensajeAlTelefono, vence: Date): Promise<ResultadoTelefono> {
  if (!esServicioDeAvisos(t.endpoint)) return 'fallo';
  try {
    const { statusCode } = await webpush.sendNotification(
      { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, JSON.stringify(mensaje),
      { vapidDetails: { subject: CONTACTO, publicKey: claves.publica, privateKey: claves.privada }, TTL: segundosDeVida(vence), timeout: ESPERA_MAXIMA_MS },
    );
    return resultadoDeRespuesta(statusCode);
  } catch (error) {
    return resultadoDeRespuesta(error instanceof webpush.WebPushError ? error.statusCode : undefined);
  }
}

async function armarEnvio(claves: ClavesDeAviso): Promise<Envio> {
  const supabase = crearClienteSinSesion();
  const p_secreto = await secretoDeEnvio(claves.privada);
  return {
    tomar: async (p_solo_urgentes) => {
      const { data, error } = await supabase.rpc('tomar_avisos_para_telefono', { p_secreto, p_solo_urgentes });
      return error ? [] : ((data as Fila[] | null) ?? []).map(aAviso);
    },
    mandar: (telefono, mensaje, aviso) => mandarPush(claves, telefono, mensaje, aviso.iniciaEn),
    marcar: async (p_aviso, p_estado) => { await supabase.rpc('marcar_envio', { p_secreto, p_aviso, p_estado }); },
    quitarTelefono: async (p_endpoint) => { await supabase.rpc('quitar_suscripcion_vencida', { p_secreto, p_endpoint }); },
  };
}

async function mandarAvisosPendientes(): Promise<void> {
  const claves = leerClaves();
  if (!claves || !leerConfigSupabase()) return;
  try {
    await mandarTanda(await armarEnvio(claves), new Date());
  } catch {
    console.error('Te avisamos: una tanda de avisos no se pudo mandar.');
  }
}

/** Manda lo que falte cuando la respuesta ya salió: nadie espera por esto. */
export function mandarAvisosDespues(): void {
  after(mandarAvisosPendientes);
}
