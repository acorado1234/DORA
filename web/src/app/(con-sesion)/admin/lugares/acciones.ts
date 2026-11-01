'use server';
/**
 * ADMIN · LUGARES (acciones): agregar un lugar al catálogo y apagarlo o encenderlo.
 * Antes de escribir se revisa que quien pide sea admin; la base lo vuelve a revisar (RLS).
 */
import { refresh } from 'next/cache';
import { agregarLugar, cambiarActivoLugar, soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerLugarDelFormulario, prepararLugar, validarLugar, type DatosLugar, type ErroresLugar } from '@/dominio/lugares';
import { esIdValido } from '@/dominio/ids';

export type EstadoAgregarLugar = { errores: ErroresLugar; datos?: DatosLugar; general?: string; agregado?: string };

const NO_DISPONIBLE = 'Esta página no está disponible.';

export async function agregarLugarAccion(_previo: EstadoAgregarLugar, formulario: FormData): Promise<EstadoAgregarLugar> {
  await exigirPerfil();
  const datos = prepararLugar(leerLugarDelFormulario(formulario));
  if (!(await soyAdmin())) return { errores: {}, datos, general: NO_DISPONIBLE };
  const errores = validarLugar(datos);
  if (Object.keys(errores).length > 0) return { errores, datos };
  try {
    await agregarLugar(datos);
  } catch {
    return { errores: {}, datos, general: 'No pudimos agregar el lugar. Probá otra vez en un momento.' };
  }
  refresh();
  return { errores: {}, agregado: datos.nombre };
}

export type EstadoCambiarLugar = { error?: string };

export async function cambiarLugarAccion(_previo: EstadoCambiarLugar, formulario: FormData): Promise<EstadoCambiarLugar> {
  await exigirPerfil();
  if (!(await soyAdmin())) return { error: NO_DISPONIBLE };
  const id = String(formulario.get('lugarId') ?? '');
  if (!esIdValido(id)) return { error: 'Ese lugar no existe.' };
  try {
    await cambiarActivoLugar(id, formulario.get('activo') === 'si');
  } catch {
    return { error: 'No pudimos cambiar el lugar. Probá otra vez.' };
  }
  refresh();
  return {};
}
