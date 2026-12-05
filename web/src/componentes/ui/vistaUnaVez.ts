'use client';
/**
 * VISTA UNA VEZ: recuerda en este navegador que algo ya se vio (una celebración, por ejemplo).
 * Si el almacenamiento falla, se toma como "ya visto" para no repetirlo en cada visita.
 * En el servidor también es "ya visto": lo que se ve una sola vez aparece solo en el navegador.
 */
import { useCallback, useState, useSyncExternalStore } from 'react';
import { escucharAlmacenamiento, guardar } from './almacenamiento';

function yaSeVio(clave: string): boolean {
  try {
    return window.localStorage.getItem(clave) === '1';
  } catch {
    return true;
  }
}

/** Devuelve si toca mostrarlo y cómo marcarlo como visto (deja de mostrarse enseguida aunque no se pueda guardar). */
export function useVistaUnaVez(clave: string): { mostrar: boolean; marcarVista: () => void } {
  const vista = useSyncExternalStore(escucharAlmacenamiento, () => yaSeVio(clave), () => true);
  const [cerrada, setCerrada] = useState(false);
  const marcarVista = useCallback(() => {
    guardar(clave, '1');
    setCerrada(true);
  }, [clave]);
  return { mostrar: !vista && !cerrada, marcarVista };
}
