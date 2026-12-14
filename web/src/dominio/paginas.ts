/**
 * PÁGINAS (regla): toda lista que crece se trae de a TAMANO_PAGINA filas, de la más nueva a la más vieja.
 * La siguiente página se pide "después de la última que viste" (fecha + id), no saltando N filas:
 * así, aunque lleguen filas nuevas o dos tengan la misma fecha, no se repite ni se salta ninguna.
 */

export const TAMANO_PAGINA = 30;

/** Dónde quedó la página anterior: la fecha tal como la guarda la base y el id de la última fila. */
export type Cursor = { creado: string; id: string };

export type Pagina<T> = { filas: T[]; siguiente: Cursor | null };

const FECHA_DE_LA_BASE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}(:\d{2})?)$/;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEPARADOR = '_';

/** Se piden tamano + 1 filas: si llegó la de más, quedan otras afuera. Para listas con tope fijo y sin "Ver más". */
export function soloLasPrimeras<T>(filas: T[], tamano = TAMANO_PAGINA): { filas: T[]; hayMas: boolean } {
  return { filas: filas.slice(0, tamano), hayMas: filas.length > tamano };
}

/** Como soloLasPrimeras, y el cursor de la página siguiente es la última fila que sí se muestra. */
export function cortarPagina<T extends Cursor>(filas: T[], tamano = TAMANO_PAGINA): Pagina<T> {
  const { filas: pagina, hayMas } = soloLasPrimeras(filas, tamano);
  const ultima = pagina.at(-1);
  return { filas: pagina, siguiente: hayMas && ultima ? { creado: ultima.creado, id: ultima.id } : null };
}

/** El cursor como texto para el enlace "Ver más". */
export function cursorATexto(cursor: Cursor): string {
  return `${cursor.creado}${SEPARADOR}${cursor.id}`;
}

/** Lee el cursor de un enlace. Cualquier cosa rara (editada a mano) vale como "desde el principio". */
export function leerCursor(texto: string | string[] | undefined): Cursor | null {
  if (typeof texto !== 'string') return null;
  const corte = texto.lastIndexOf(SEPARADOR);
  if (corte < 0) return null;
  const creado = texto.slice(0, corte);
  const id = texto.slice(corte + 1);
  if (!FECHA_DE_LA_BASE.test(creado) || !ID.test(id) || Number.isNaN(Date.parse(creado))) return null;
  return { creado, id };
}

/** Si una fila va después del cursor en el orden de la lista (más nueva primero; con la misma fecha, id mayor primero). */
export function vaDespuesDe(fila: Cursor, cursor: Cursor): boolean {
  const fecha = Date.parse(fila.creado) - Date.parse(cursor.creado);
  if (fecha !== 0) return fecha < 0;
  return fila.id < cursor.id;
}
