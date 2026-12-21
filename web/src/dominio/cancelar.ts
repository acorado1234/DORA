/**
 * CANCELAR UNAS GANAS (reglas y textos, s60-2): quién puede, hasta cuándo, los motivos y qué lee quien iba.
 * Nunca se culpa a nadie: se dice qué pasó y a dónde seguir. La base revisa lo mismo (cancelar_ganas) y
 * les avisa a quienes iban.
 */

/** Los motivos de quien organiza, en el orden de la hoja. */
export const MOTIVOS_PARA_CANCELAR = [
  { id: 'no_puedo', texto: 'No puedo ese día' },
  { id: 'lugar', texto: 'Falló el lugar' },
  { id: 'clima', texto: 'Por el clima' },
  { id: 'otro', texto: 'Otra cosa' },
] as const;

/** 'revision' es el motivo cuando cancela una persona del equipo de DORA. */
export type MotivoDeCancelacion = (typeof MOTIVOS_PARA_CANCELAR)[number]['id'] | 'revision';

export const TEXTO_ENLACE_CANCELAR = 'Ya no se puede hacer';
export const TEXTO_ENLACE_CANCELAR_ADMIN = 'Cancelar estas ganas';

const LO_QUE_LEE_QUIEN_IBA: Record<MotivoDeCancelacion, string | null> = {
  no_puedo: 'quien organiza no puede ese día',
  lugar: 'el lugar no se puede usar ese día',
  clima: 'por el clima',
  otro: null,
  revision: 'el equipo de DORA lo decidió al revisarlo',
};

export function esMotivoDeCancelacion(valor: unknown): valor is MotivoDeCancelacion {
  return typeof valor === 'string' && Object.hasOwn(LO_QUE_LEE_QUIEN_IBA, valor);
}

/** Quien organiza o el equipo de DORA, y solo mientras no empiecen. */
export function puedeCancelarGanas(
  e: { cancelado: boolean; iniciaEn: Date }, quien: { organizo: boolean; soyAdmin: boolean }, ahora: Date = new Date(),
): boolean {
  return (quien.organizo || quien.soyAdmin) && !e.cancelado && ahora < e.iniciaEn;
}

/** "Se canceló: por el clima." Sin motivo que contar (otra cosa, o quien organizaba borró su cuenta): "Se canceló." */
export function textoSeCancelo(motivo: MotivoDeCancelacion | null): string {
  const porque = motivo && LO_QUE_LEE_QUIEN_IBA[motivo];
  return porque ? `Se canceló: ${porque}.` : 'Se canceló.';
}

/** A cuántas personas se les avisa, sin contar a quien cancela. */
export function textoAQuienesAvisa(cuantas: number): string {
  if (cuantas <= 0) return 'Todavía no se apuntó nadie más, así que no hay a quién avisarle.';
  return cuantas === 1 ? 'Le avisamos a la persona que iba.' : `Les avisamos a las ${cuantas} personas que iban.`;
}

/** Quien organiza puede proponer otro día si son de una comunidad y no las canceló el equipo de DORA. */
export function puedeProbarOtroDia(motivo: MotivoDeCancelacion | null, comunidadId: string | null): boolean {
  return comunidadId !== null && motivo !== 'revision';
}
