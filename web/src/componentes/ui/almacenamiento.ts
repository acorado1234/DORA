'use client';
/**
 * ALMACENAMIENTO DEL TELÉFONO: leer, guardar y escuchar localStorage sin romper nada si está bloqueado
 * (modo privado, datos borrados). Lo usan las tarjetas que se recuerdan por teléfono.
 */

/** Avisa si otra pestaña cambió algo guardado. Para useSyncExternalStore. */
export function escucharAlmacenamiento(avisar: () => void) {
  window.addEventListener('storage', avisar);
  return () => window.removeEventListener('storage', avisar);
}

/** Lo guardado con esa clave, o null si no hay o no se puede leer. */
export function leerGuardado(clave: string): string | null {
  try {
    return window.localStorage.getItem(clave);
  } catch {
    return null;
  }
}

/** Guarda si se puede; si no, no pasa nada (la tarjeta se oculta solo en esta visita). */
export function guardar(clave: string, valor: string): void {
  try {
    window.localStorage.setItem(clave, valor);
  } catch {
    // sin almacenamiento: no pasa nada
  }
}
