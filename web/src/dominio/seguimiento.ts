/**
 * "SEGUÍ MI ENCUENTRO" (s66-1): el enlace que una persona le manda a alguien de confianza para que vea,
 * sin cuenta, si ya llegó y si ya está en casa. DORA guarda un código que vence, no el contacto ni el mensaje.
 * Aquí: cuándo vence, si un código tiene forma válida, cómo se lee el estado que da la base y sus textos.
 */
import { horaCorta, terminaEn } from './eventos';

/** El enlace sirve hasta 3 h después de que termina el encuentro. */
export const HORAS_DE_SEGUIMIENTO_DESPUES_DEL_FIN = 3;

/** Los tres estados que devuelve leer_seguimiento. */
export const ESTADOS_DE_SEGUIMIENTO = ['no_llego', 'llego', 'en_casa'] as const;
export type EstadoDeSeguimiento = (typeof ESTADOS_DE_SEGUIMIENTO)[number];

type EncuentroSeguido = { iniciaEn: Date; duracionMin: number };

/** A qué hora deja de servir el enlace. */
export function venceSeguimientoEn(e: EncuentroSeguido): Date {
  return new Date(terminaEn(e).getTime() + HORAS_DE_SEGUIMIENTO_DESPUES_DEL_FIN * 3_600_000);
}

/** ¿El enlace todavía se puede ver? Revocado o vencido, no. */
export function seguimientoVigente(e: EncuentroSeguido, ahora: Date, revocado = false): boolean {
  return !revocado && ahora.getTime() < venceSeguimientoEn(e).getTime();
}

/** El código del enlace: 64 letras de 0-9 y a-f (lo arma la base al azar). */
export function esCodigoDeSeguimiento(texto: string): boolean {
  return /^[0-9a-f]{64}$/.test(texto);
}

/** El estado como lo da la base; cualquier otra cosa no se muestra. */
export function leerEstadoDeSeguimiento(valor: unknown): EstadoDeSeguimiento | null {
  return ESTADOS_DE_SEGUIMIENTO.find((e) => e === valor) ?? null;
}

/** "Todavía no llegó" / "Llegó a las 10:05" / "Dijo que ya está en casa a las 13:20". Sin hora, sin "a las". */
export function textoDelSeguimiento(estado: EstadoDeSeguimiento, hora: Date | null): string {
  const aLas = hora ? ` a las ${horaCorta(hora)}` : '';
  if (estado === 'en_casa') return `Dijo que ya está en casa${aLas}`;
  if (estado === 'llego') return `Llegó${aLas}`;
  return 'Todavía no llegó';
}

// ===== La pantalla del enlace (s66-2) =====

/** La ruta pública del enlace: /sigo/<código>. */
export const RUTA_SEGUIMIENTO = '/sigo';

export function rutaDeSeguimiento(codigo: string): string {
  return `${RUTA_SEGUIMIENTO}/${codigo}`;
}

/** Lo que se suma al WhatsApp de "Avisar a alguien de confianza". */
export function lineaDeSeguimiento(enlace: string): string {
  return `Seguí cómo voy acá: ${enlace}`;
}

/**
 * El WhatsApp de siempre con la línea del enlace al final. Solo acepta un WhatsApp de DORA (wa.me con texto);
 * cualquier otra cosa da null, así nadie puede mandar a otra página.
 */
export function whatsAppConSeguimiento(enlaceWhatsApp: string, enlaceSeguimiento: string | null): string | null {
  let url: URL;
  try { url = new URL(enlaceWhatsApp); } catch { return null; }
  const texto = url.searchParams.get('text');
  if (url.origin !== 'https://wa.me' || url.pathname !== '/' || !texto) return null;
  const completo = enlaceSeguimiento ? `${texto} ${lineaDeSeguimiento(enlaceSeguimiento)}` : texto;
  return `https://wa.me/?text=${encodeURIComponent(completo)}`;
}

export const TEXTO_NO_ES_EMERGENCIA = 'DORA no es un servicio de emergencia. Si no tenés noticias y te preocupa, llamale o llamá al 110.';
export const TEXTO_TODAVIA_NO_EN_CASA = 'Todavía no confirmó que llegó a casa. Escribile o llamale.';
export const TEXTO_ENLACE_INACTIVO = 'Este enlace ya no está activo.';
export const TEXTO_ENLACE_INACTIVO_DETALLE = 'Quien te lo mandó dejó de compartirlo o el encuentro terminó hace rato. Si te preocupa, escribile o llamale.';
export const TEXTO_DEJAR_DE_COMPARTIR = 'Dejar de compartir';
export const TEXTO_DEJASTE_DE_COMPARTIR = 'Listo: el enlace que mandaste ya no muestra nada.';
