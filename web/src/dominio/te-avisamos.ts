/**
 * TE AVISAMOS (reglas, ítem s24-1): qué aviso sale al teléfono aunque DORA esté cerrada.
 * Pocos y útiles: solo tres tipos, máximo 2 por persona al día y nunca de noche.
 * Nunca promoción ni marcas. Estudiantes de 13 a 17, solo lo de su institución.
 * El permiso de cada teléfono vive en la tabla suscripciones_aviso (migración
 * 20261211150000_suscripciones_aviso.sql); qué avisos faltan por mandar, en
 * 20261218030000_te_avisamos_envio.sql (s24-3). Mandarlos, en mandar-avisos.ts (s24-4).
 * Qué se ofrece en la página de unas ganas ("Avisame cuando se arme" o "Instalá DORA") se decide aquí (s24-2).
 */
import type { TipoAviso } from './avisos';
import { DESFASE_GUATEMALA_MS } from './calendario';
import { diaEnGuatemala } from './salidas';

/** Se armó · ¿Seguís yendo mañana? · Faltan pocas en unas ganas donde ya está. */
export const TIPOS_QUE_LLEGAN_AL_TELEFONO = ['se_armo', 'seguis_yendo', 'faltan_2'] as const satisfies readonly TipoAviso[];

export const MAXIMO_AL_DIA = 2;
/** De 22:00 a 6:59 (hora de Guatemala) no sale nada. */
export const HORA_EN_QUE_SE_CALLA = 22;
export const HORA_EN_QUE_VUELVE = 7;

export type AvisoAlTelefono = {
  tipo: string;
  /** true si el encuentro es de la institución de la persona (solo importa a estudiantes). */
  esDeSuInstitucion: boolean;
};

export type QuienRecibe = {
  /** Avisos al teléfono que ya le salieron hoy (día de Guatemala). */
  enviadosHoy: number;
  esEstudiante: boolean;
};

/** La hora en Guatemala (0 a 23): siempre UTC−6. */
export function horaEnGuatemala(ahora: Date): number {
  return new Date(ahora.getTime() + DESFASE_GUATEMALA_MS).getUTCHours();
}

/** true si es hora de silencio (de noche no se molesta a nadie). */
export function esDeNoche(ahora: Date): boolean {
  const hora = horaEnGuatemala(ahora);
  return hora >= HORA_EN_QUE_SE_CALLA || hora < HORA_EN_QUE_VUELVE;
}

function esTipoQueLlega(tipo: string): boolean {
  return (TIPOS_QUE_LLEGAN_AL_TELEFONO as readonly string[]).includes(tipo);
}

/** true solo si este aviso puede salir ahora al teléfono de esta persona. */
export function quePushSeEnvia(aviso: AvisoAlTelefono, quien: QuienRecibe, ahora: Date = new Date()): boolean {
  if (!esTipoQueLlega(aviso.tipo)) return false;
  if (quien.esEstudiante && !aviso.esDeSuInstitucion) return false;
  if (quien.enviadosHoy >= MAXIMO_AL_DIA) return false;
  return !esDeNoche(ahora);
}

/** "avisar": botón "Avisame cuando se arme". "instalar": iPhone sin instalar (ahí no hay avisos). null: nada. */
export type OfertaDeAviso = 'avisar' | 'instalar' | null;

export type DatosParaOfrecerAviso = {
  /** Adrián ya puso la clave pública en Vercel (ad08). Sin ella no se ofrece nada. */
  hayClave: boolean;
  /** El navegador sabe recibir avisos (service worker + PushManager + Notification). */
  soportaAvisos: boolean;
  esIphone: boolean;
  /** Ya se abre desde el ícono o desde la app de la tienda. */
  instalada: boolean;
  permiso: 'default' | 'granted' | 'denied';
  /** Este teléfono ya está suscrito. */
  yaSuscrita: boolean;
  /** Tocó "Ahora no" hoy (día de Guatemala). */
  ocultoHoy: boolean;
};

/** Qué ofrecer después de "Yo también": nunca insiste, nunca a quien ya dijo que no. */
export function queOfrecerDeAviso(d: DatosParaOfrecerAviso): OfertaDeAviso {
  if (!d.hayClave || d.ocultoHoy || d.yaSuscrita || d.permiso === 'denied') return null;
  if (d.esIphone && !d.instalada) return 'instalar';
  return d.soportaAvisos ? 'avisar' : null;
}

/** true si el "Ahora no" guardado es de hoy (día de Guatemala); cualquier cosa rara cuenta como "no". */
export function seOcultoHoy(guardado: string | null, ahora: Date): boolean {
  if (!guardado) return false;
  const fecha = new Date(guardado);
  return !Number.isNaN(fecha.getTime()) && diaEnGuatemala(fecha) === diaEnGuatemala(ahora);
}

export type SuscripcionDelTelefono = { endpoint: string; p256dh: string; auth: string };

const LLAVE = /^[A-Za-z0-9_=-]{1,200}$/;

/** Las mismas reglas que la tabla suscripciones_aviso: se revisa antes de mandar a la base. */
export function esSuscripcionValida(s: SuscripcionDelTelefono): boolean {
  return /^https:\/\//.test(s.endpoint) && s.endpoint.length >= 20 && s.endpoint.length <= 1000
    && LLAVE.test(s.p256dh) && LLAVE.test(s.auth);
}
