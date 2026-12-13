/**
 * PÁGINAS (acceso a datos): cómo se le pide a la base "lo que va después del cursor" (regla en dominio/paginas.ts).
 */
import type { Cursor } from '@/dominio/paginas';

/** Lo que va después del cursor (más nuevo primero; con la misma fecha, id mayor primero), en el idioma de la base. */
export function despuesDe({ creado, id }: Cursor, columnaFecha = 'creado'): string {
  return `${columnaFecha}.lt."${creado}",and(${columnaFecha}.eq."${creado}",id.lt.${id})`;
}
