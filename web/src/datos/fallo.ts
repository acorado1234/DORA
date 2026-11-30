/**
 * FALLO (acceso a datos): cuando Supabase devuelve un error, todas las piezas de datos/ lo
 * cuentan igual, "No se pudo <qué>: <lo que dijo la base>", para que la pantalla de error y
 * los registros de Vercel siempre se lean de la misma forma.
 */
export function fallo(que: string, error: { message: string }): never {
  throw new Error(`No se pudo ${que}: ${error.message}`);
}
