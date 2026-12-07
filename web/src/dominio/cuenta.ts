/**
 * CUENTA (s45-1): qué pasa al borrar la cuenta, dicho en simple para la
 * pantalla de confirmación. La base hace lo mismo en borrar_mi_cuenta().
 * Para confirmar (s45-2), la persona escribe BORRAR: un toque por error no basta.
 */

/** La palabra que hay que escribir para que se active el botón de borrar. */
export const PALABRA_PARA_BORRAR = 'BORRAR';

/** ¿Escribió BORRAR? Sin importar mayúsculas ni espacios de más. */
export function confirmoBorrar(texto: unknown): boolean {
  return typeof texto === 'string' && texto.trim().toUpperCase() === PALABRA_PARA_BORRAR;
}

/** Lo que la persona tiene hoy en DORA y cambia al borrar la cuenta. */
export type ResumenDeCuenta = {
  ganasQueVienen: number;
  encuentrosQueVienen: number;
  encuentrosPasados: number;
};

function cuantos(n: number, uno: string, varios: string): string {
  return n === 1 ? `1 ${uno}` : `${n} ${varios}`;
}

/** Las líneas que verá la persona antes de confirmar que borra su cuenta. */
export function queSeBorraAlBorrarCuenta(resumen: ResumenDeCuenta): string[] {
  const lineas = ['Se borran tu nombre, tus fotos, tus publicaciones y tus recuerdos.'];
  if (resumen.ganasQueVienen > 0) {
    const cuales = resumen.ganasQueVienen === 1 ? 'tus ganas que vienen' : `tus ${resumen.ganasQueVienen} ganas que vienen`;
    lineas.push(`Se cancelan ${cuales}. Quienes iban verán que se canceló.`);
  }
  if (resumen.encuentrosQueVienen > 0) {
    lineas.push(`Dejás de ir a ${cuantos(resumen.encuentrosQueVienen, 'encuentro que viene', 'encuentros que vienen')}.`);
  }
  if (resumen.encuentrosPasados > 0) {
    lineas.push(`${resumen.encuentrosPasados === 1 ? 'El encuentro donde ya estuviste sigue' : `Los ${resumen.encuentrosPasados} encuentros donde ya estuviste siguen`} contando, sin tu nombre.`);
  }
  lineas.push('Esto no se puede deshacer.');
  return lineas;
}
