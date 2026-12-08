/**
 * BLOQUEOS (s46-1): quitar de una lista lo de las personas con las que hay un
 * bloqueo (en cualquier dirección), para Cerca, Para vos y el feed.
 * La base dice con quién hay bloqueo (con_bloqueo) sin decir quién lo puso.
 * En un presencial compartido (s46-3), quien bloqueó ve una línea privada para decidir si va;
 * la persona bloqueada no ve nada.
 *
 * Regla de fuego: esto NUNCA se usa en "Quiénes van" de un encuentro ni para
 * sacar a alguien de unas ganas. Por seguridad, siempre sabés quién va a estar.
 */

/** La lista sin lo de las personas bloqueadas. `deQuien` dice de quién es cada cosa. */
export function sinBloqueadas<T>(lista: readonly T[], bloqueadas: Iterable<string>, deQuien: (cosa: T) => string): T[] {
  const fuera = new Set(bloqueadas);
  if (fuera.size === 0) return [...lista];
  return lista.filter((cosa) => !fuera.has(deQuien(cosa)));
}

export const TEXTO_VA_ALGUIEN_BLOQUEADO = 'Va a estar alguien que bloqueaste.';
export const NOTA_VA_ALGUIEN_BLOQUEADO = 'Solo vos lo ves. Si preferís no ir, liberá tu lugar. Si pasó algo, contanos y lo revisamos.';

/**
 * ¿Le mostramos a quien bloqueó la línea privada "Va a estar alguien que bloqueaste"?
 * Solo en persona, si va y alguien de las inscritas es una persona que bloqueó (nunca al revés).
 */
export function vaAlguienQueBloqueaste(
  encuentro: { modalidad: string; voy: boolean },
  inscritas: readonly string[],
  bloqueadasPorMi: Iterable<string>,
): boolean {
  if (encuentro.modalidad !== 'presencial' || !encuentro.voy) return false;
  const mias = new Set(bloqueadasPorMi);
  return inscritas.some((id) => mias.has(id));
}

/** El correo para reportar lo que pasó en un encuentro: lleva el enlace, nunca quién es la persona. */
export function correoParaReportar(contacto: string, urlDelEncuentro: string): string {
  const asunto = encodeURIComponent('Reportar algo en un encuentro');
  const cuerpo = encodeURIComponent(`Encuentro: ${urlDelEncuentro}\n\nQué pasó:\n`);
  return `mailto:${contacto}?subject=${asunto}&body=${cuerpo}`;
}
