/**
 * ZONAS: la lista cerrada de zonas que una persona puede elegir en su perfil (opcional).
 * Nunca dirección ni coordenadas: solo la zona. La base revisa la misma lista
 * (migración 20261113010000_zona_de_perfil.sql); si se amplía, se amplían las dos.
 */

export const ZONAS = [
  ...Array.from({ length: 18 }, (_, i) => `Zona ${i + 1}`),
  'Mixco', 'Villa Nueva', 'San Miguel Petapa', 'Santa Catarina Pinula', 'Antigua',
] as const;

/** Lo que llega del selector: una zona de la lista, o null si no eligió (o eligió algo que no existe). */
export function leerZona(valor: unknown): string | null {
  const zona = typeof valor === 'string' ? valor.trim() : '';
  return (ZONAS as readonly string[]).includes(zona) ? zona : null;
}

/** "zona 10", " Zona 10 " y "Zona 10" son la misma zona. */
function normalizarZona(zona: string): string {
  return zona.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** ¿Las ganas son en tu zona? Sin tu zona o sin la del lugar, no. */
export function esDeTuZona(zonaLugar: string | null | undefined, tuZona: string | null | undefined): boolean {
  if (!zonaLugar || !tuZona) return false;
  return normalizarZona(zonaLugar) === normalizarZona(tuZona);
}
