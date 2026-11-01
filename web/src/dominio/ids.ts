/**
 * IDS: cómo se ve un id de la base (uuid). Se revisa antes de pedirle algo a la base
 * con un id que llegó de un formulario o de la dirección.
 */
const FORMA_UUID = /^[0-9a-f-]{36}$/i;

export function esIdValido(id: string): boolean {
  return FORMA_UUID.test(id);
}
