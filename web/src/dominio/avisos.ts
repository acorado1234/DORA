/**
 * AVISOS (reglas): qué dice cada aviso dentro de la app. Los crea la base (migración
 * 20261101030000_avisos.sql); aquí solo se decide el texto, en hechos y sin pronombres.
 */

export type TipoAviso = 'faltan_2' | 'se_armo' | 'aprobada' | 'rechazada' | 'bienvenida' | 'por_tu_invitacion' | 'algo_no_bien' | 'otra_vez' | 'primer_recuerdo' | 'seguis_yendo' | 'quedaron_pocos' | 'no_encuentra_lugar' | 'cancelada' | 'hay_dia' | 'comunidad_callada' | 'lugar_respondio';

const TEXTOS: Record<TipoAviso, (titulo: string, quien: string) => string> = {
  faltan_2: (t) => `Faltan 2 para ${t}`,
  se_armo: (t) => `Se armó: ${t}`,
  aprobada: (t) => `Ganas aprobadas: ${t}`,
  rechazada: (t) => `No se publicaron: ${t}`,
  bienvenida: (t) => `Te dieron la bienvenida en ${t}. Ya sos parte de la comunidad.`,
  por_tu_invitacion: (t, quien) => `${quien} se sumó por tu invitación a ${t}.`,
  algo_no_bien: (t) => `Algo no estuvo bien en ${t}. Revisar en Cuidado.`,
  otra_vez: (t) => `Otra vez: ${t}`,
  primer_recuerdo: (t) => `Ya hay fotos de ${t}`,
  seguis_yendo: (t) => `¿Seguís yendo mañana a ${t}?`,
  quedaron_pocos: (t) => `Quedaron pocos en ${t}. Traé a alguien o probemos otro día.`,
  no_encuentra_lugar: (t, quien) => `${quien} no encuentra el lugar de ${t}.`,
  cancelada: (t) => `Se canceló: ${t}`,
  hay_dia: (t) => `Ya hay día para ${t}: ¿vas?`,
  comunidad_callada: (t) => `¿Armamos otra vez ${t}?`,
  lugar_respondio: (t) => `El lugar respondió sobre ${t}`,
};

/** `quien` es el nombre con inicial de la persona de la que habla el aviso (si hay). */
export function textoDeAviso(tipo: string, titulo: string, quien = 'Alguien'): string {
  const texto = TEXTOS[tipo as TipoAviso];
  return texto ? texto(titulo, quien) : titulo;
}

/**
 * Adónde lleva cada aviso: a sus ganas, o a Cuidado si es para el equipo de DORA.
 * "¿Armamos otra vez…?" (comunidad callada) lleva a la tarjeta de su comunidad, si se sabe cuál.
 */
export function enlaceDeAviso(tipo: string, eventoId: string, slugComunidad: string | null = null): string {
  if (tipo === 'algo_no_bien') return '/admin/cuidado';
  if (tipo === 'comunidad_callada' && slugComunidad) return `/comunidades/${slugComunidad}#seguimos`;
  return `/eventos/${eventoId}`;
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
