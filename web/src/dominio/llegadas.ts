/**
 * LLEGADAS (reglas): cuándo se puede marcar "Ya llegué" y cómo se muestra quién está.
 * La base revisa la misma ventana (migración 20261101040000_llegadas.sql).
 * Nunca hay coordenadas aquí: si se verifica con el GPS, el cálculo vive en el teléfono.
 */

export const MINUTOS_ANTES_DE_LLEGAR = 30;
export const MINUTOS_DESPUES_DE_EMPEZAR = 60;

/** "Ya llegué" se puede tocar desde 30 min antes hasta 1 h después de la hora. */
export function estaEnVentanaDeLlegada(iniciaEn: Date, ahora: Date = new Date()): boolean {
  const desde = iniciaEn.getTime() - MINUTOS_ANTES_DE_LLEGAR * 60_000;
  const hasta = iniciaEn.getTime() + MINUTOS_DESPUES_DE_EMPEZAR * 60_000;
  return ahora.getTime() >= desde && ahora.getTime() <= hasta;
}

/** "Ana M.": nombre y la inicial del último apellido. Nunca el nombre completo. */
export function nombreConInicial(nombre: string): string {
  const partes = nombre.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (partes.length === 0) return 'Alguien';
  if (partes.length === 1) return partes[0];
  return `${partes[0]} ${partes[partes.length - 1].charAt(0).toUpperCase()}.`;
}

/** "Ya están aquí: Ana M., Luis R." (o "Ya está aquí: Ana M."). */
export function textoYaEstanAqui(nombres: string[]): string | null {
  if (nombres.length === 0) return null;
  const lista = nombres.map(nombreConInicial).join(', ');
  return nombres.length === 1 ? `Ya está aquí: ${lista}` : `Ya están aquí: ${lista}`;
}
