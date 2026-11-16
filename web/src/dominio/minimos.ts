/**
 * MÍNIMOS SEGÚN RIESGO: con cuántas personas se arman unas ganas (docs/SEGURIDAD.md).
 * Nunca a solas. El número depende de cuánto riesgo hay:
 *   presencial entre desconocidos            → 5
 *   presencial donde todos ya coincidieron   → 3
 *   virtual entre adultos                    → 2
 *   virtual con una institución (estudiantes) → 5, como siempre
 * Quien organiza puede pedir más, nunca menos.
 * Es la única fuente de estos números: las pantallas y la base copian de aquí.
 */

export const MINIMO_DESCONOCIDOS = 5;
export const MINIMO_YA_COINCIDIERON = 3;
export const MINIMO_VIRTUAL_ADULTOS = 2;

/** La única frase que explica el número: solo donde se cuenta cómo funciona, nunca en cada tarjeta. */
export const TEXTO_SOMOS_EN_PERSONA = `Con desconocidos, en persona, somos ${MINIMO_DESCONOCIDOS}.`;

export type SituacionDeGanas = {
  modalidad: 'presencial' | 'virtual';
  /** Las ganas son de un colegio o institución (puede haber estudiantes). */
  conInstitucion: boolean;
  /** Cada persona apuntada ya llegó (verificada) a un encuentro con otra de las apuntadas. */
  todosYaCoincidieron: boolean;
};

/** El mínimo más bajo con el que pueden armarse estas ganas. */
export function minimoDeGanas(s: SituacionDeGanas): number {
  if (s.conInstitucion) return MINIMO_DESCONOCIDOS;
  if (s.modalidad === 'virtual') return MINIMO_VIRTUAL_ADULTOS;
  return s.todosYaCoincidieron ? MINIMO_YA_COINCIDIERON : MINIMO_DESCONOCIDOS;
}

/**
 * ¿Ya coincidieron? Cada persona tiene al menos una llegada verificada a un
 * mismo encuentro con otra de las apuntadas. Recibe, por persona, los ids de
 * los encuentros a los que llegó verificada. Con menos de 2 personas, no.
 */
export function yaCoincidieron(llegadasPorPersona: readonly (readonly string[])[]): boolean {
  if (llegadasPorPersona.length < 2) return false;
  return llegadasPorPersona.every((mias, i) =>
    llegadasPorPersona.some((otras, j) => j !== i && mias.some((id) => otras.includes(id))),
  );
}
