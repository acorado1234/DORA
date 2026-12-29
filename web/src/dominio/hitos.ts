/**
 * HITOS CELEBRADOS (reglas): s72-1, de "Números que dan orgullo". Una línea que celebra el escalón
 * más alto alcanzado, nunca un ranking ni una comparación entre personas.
 * Solo cuentan llegadas verificadas con «Ya llegué»: los números ya llegan así (numeros-perfil.ts y panel).
 */

/** Personas distintas que una comunidad movió con llegada verificada. */
export const ESCALONES_COMUNIDAD = [10, 25, 50, 100, 250] as const;
/** Encuentros tuyos con «Ya llegué» verificado. */
export const ESCALONES_TUYOS = [1, 5, 10, 25] as const;

/** El escalón más alto que el número ya alcanzó, o null si no llega ni al primero. */
export function ultimoHito(numero: number, escalones: readonly number[] = ESCALONES_COMUNIDAD): number | null {
  const alcanzados = escalones.filter((e) => numero >= e);
  return alcanzados.length > 0 ? Math.max(...alcanzados) : null;
}

/** La línea de la comunidad ("Esta comunidad ya movió 25 personas"), o null bajo el primer escalón. */
export function hitoDeComunidad(personasMovidas: number): string | null {
  const hito = ultimoHito(personasMovidas, ESCALONES_COMUNIDAD);
  return hito === null ? null : `Esta comunidad ya movió ${hito} personas`;
}

/** La línea de tu perfil ("Ya llegaste a 5 encuentros"), o null sin ninguno. La base entrega la cifra desde 3, así que el primer escalón no dice "primer". */
export function hitoTuyo(encuentrosVerificados: number): string | null {
  const hito = ultimoHito(encuentrosVerificados, ESCALONES_TUYOS);
  if (hito === null) return null;
  return hito === 1 ? 'Ya saliste en persona con DORA' : `Ya llegaste a ${hito} encuentros`;
}

// ===== compartir el hito (s72-2) =====

/** Solo quien creó una comunidad abierta comparte su hito: nunca un miembro común ni una comunidad de institución (puede tener estudiantes). */
export function puedeCompartirHitoDeComunidad(c: { esQuienLaCreo: boolean; tipo: 'abierta' | 'institucion' }): boolean {
  return c.esQuienLaCreo && c.tipo === 'abierta';
}

/** El mensaje del hito de una comunidad: el escalón, el nombre, DORA y el enlace. Sin lema ni nombres de personas. */
export function textoParaCompartirHitoDeComunidad(nombre: string, personasMovidas: number, url: string): string | null {
  const hito = ultimoHito(personasMovidas, ESCALONES_COMUNIDAD);
  return hito === null ? null : `«${nombre.trim()}» ya movió ${hito} personas con DORA. Sumate: ${url}`;
}

/** El mensaje del hito de tu perfil, con "Mis salidas" y el enlace a tu perfil. */
export function textoParaCompartirHitoTuyo(encuentrosVerificados: number, url: string): string | null {
  const hito = ultimoHito(encuentrosVerificados, ESCALONES_TUYOS);
  if (hito === null) return null;
  const logro = hito === 1 ? 'Ya salí en persona con DORA' : `Ya llegué a ${hito} encuentros con DORA`;
  return `${logro}. Mirá Mis salidas: ${url}`;
}
