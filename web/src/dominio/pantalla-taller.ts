/**
 * PANTALLA DEL TALLER (reglas): lo que se proyecta en el salón en /taller/CODIGO/pantalla.
 * Solo números y el título de las ganas, nunca personas. La base ya esconde los entrados
 * con menos de 5 (migración 20270103030000, pantalla_taller): aquí llega null y se invita a escanear.
 */

/** "Escaneá el QR" mientras la base no da número (menos de 5); "Ya entró 1" / "Ya entraron N" con número. */
export function textoDelContador(entrados: number | null): string {
  if (entrados === null || !Number.isInteger(entrados) || entrados < 1) return 'Escaneá el QR';
  return entrados === 1 ? 'Ya entró 1' : `Ya entraron ${entrados}`;
}
