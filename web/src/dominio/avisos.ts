/**
 * AVISOS (reglas): qué dice cada aviso dentro de la app. Los crea la base (migración
 * 20261101030000_avisos.sql); aquí solo se decide el texto, en hechos y sin pronombres.
 */

export type TipoAviso = 'faltan_2' | 'se_armo' | 'aprobada' | 'rechazada' | 'bienvenida' | 'por_tu_invitacion';

const TEXTOS: Record<TipoAviso, (titulo: string, quien: string) => string> = {
  faltan_2: (t) => `Faltan 2 para ${t}`,
  se_armo: (t) => `Se armó: ${t}`,
  aprobada: (t) => `Ganas aprobadas: ${t}`,
  rechazada: (t) => `No se publicaron: ${t}`,
  bienvenida: (t) => `Te dieron la bienvenida en ${t}. Ya sos parte de la comunidad.`,
  por_tu_invitacion: (t, quien) => `${quien} se sumó por tu invitación a ${t}.`,
};

/** `quien` es el nombre con inicial de la persona de la que habla el aviso (si hay). */
export function textoDeAviso(tipo: string, titulo: string, quien = 'Alguien'): string {
  const texto = TEXTOS[tipo as TipoAviso];
  return texto ? texto(titulo, quien) : titulo;
}

/** "Van juntos · Mario R." (o varias personas). Sin conteos ni rankings. */
export function textoVanJuntos(nombres: string[]): string | null {
  return nombres.length > 0 ? `Van juntos · ${nombres.join(', ')}` : null;
}

/** "9+" cuando son muchos: la campana no crece sin fin. */
export function numeroDeCampana(sinLeer: number): string | null {
  if (sinLeer <= 0) return null;
  return sinLeer > 9 ? '9+' : String(sinLeer);
}
