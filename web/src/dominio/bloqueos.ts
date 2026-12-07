/**
 * BLOQUEOS (s46-1): quitar de una lista lo de las personas con las que hay un
 * bloqueo (en cualquier dirección), para Cerca, Para vos y el feed.
 * La base dice con quién hay bloqueo (con_bloqueo) sin decir quién lo puso.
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
