'use server';
/**
 * ADMIN · CLAVES DE AVISO (acción, s24-4): guarda la huella del secreto. Las claves nunca llegan aquí.
 * Antes se revisa que sea admin; la base lo vuelve a revisar (guardar_huella_de_envio).
 */
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { guardarHuellaDeEnvio } from '@/datos/te-avisamos';
import { esHuellaValida } from '@/dominio/claves-aviso';

export async function guardarHuellaAccion(huella: string): Promise<boolean> {
  await exigirPerfil();
  if (!(await soyAdmin()) || !esHuellaValida(huella)) return false;
  return guardarHuellaDeEnvio(huella);
}
