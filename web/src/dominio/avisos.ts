/**
 * AVISOS (reglas): qué dice cada aviso dentro de la app. Los crea la base (migración
 * 20261101030000_avisos.sql); aquí solo se decide el texto, en hechos y sin pronombres.
 */

export type TipoAviso = 'faltan_2' | 'se_armo' | 'aprobada' | 'rechazada' | 'bienvenida';

const TEXTOS: Record<TipoAviso, (titulo: string) => string> = {
  faltan_2: (t) => `Faltan 2 para ${t}`,
  se_armo: (t) => `Se armó: ${t}`,
  aprobada: (t) => `Ganas aprobadas: ${t}`,
  rechazada: (t) => `No se publicaron: ${t}`,
  bienvenida: (t) => `Te dieron la bienvenida en ${t}. Ya sos parte de la comunidad.`,
};

export function textoDeAviso(tipo: string, titulo: string): string {
  const texto = TEXTOS[tipo as TipoAviso];
  return texto ? texto(titulo) : titulo;
}

/** "9+" cuando son muchos: la campana no crece sin fin. */
export function numeroDeCampana(sinLeer: number): string | null {
  if (sinLeer <= 0) return null;
  return sinLeer > 9 ? '9+' : String(sinLeer);
}
