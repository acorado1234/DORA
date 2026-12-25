'use server';
/**
 * ADMIN · TALLERES (acciones): crear el enlace de un taller y apagarlo o encenderlo.
 * Antes de escribir se revisa que quien pide sea admin; la base lo vuelve a revisar (RLS).
 */
import { refresh } from 'next/cache';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { cambiarActivoTaller, crearTaller } from '@/datos/talleres';
import { esIdValido } from '@/dominio/ids';
import { prepararTaller, validarTaller, type DatosTaller, type ErroresTaller } from '@/dominio/talleres';

export type EstadoCrearTaller = { errores: ErroresTaller; datos?: DatosTaller; general?: string; creado?: string };
export type EstadoCambiarTaller = { error?: string };

const NO_DISPONIBLE = 'Esta página no está disponible.';

function leerTallerDelFormulario(formulario: FormData): DatosTaller {
  const texto = (campo: string) => String(formulario.get(campo) ?? '');
  return prepararTaller({ nombre: texto('nombre'), codigo: texto('codigo'), eventoId: texto('eventoId') });
}

export async function crearTallerAccion(_previo: EstadoCrearTaller, formulario: FormData): Promise<EstadoCrearTaller> {
  await exigirPerfil();
  const datos = leerTallerDelFormulario(formulario);
  if (!(await soyAdmin())) return { errores: {}, datos, general: NO_DISPONIBLE };
  const errores = validarTaller(datos);
  if (datos.eventoId && !esIdValido(datos.eventoId)) errores.eventoId = 'Elegí las ganas a las que lleva el enlace.';
  if (Object.keys(errores).length > 0) return { errores, datos };
  const resultado = await crearTaller(datos);
  if (resultado === 'repetido') return { errores: { codigo: 'Ese código ya lo tiene otro taller. Probá con otro.' }, datos };
  if (resultado === 'error') return { errores: {}, datos, general: 'No pudimos crear el taller. Probá otra vez en un momento.' };
  refresh();
  return { errores: {}, creado: datos.nombre };
}

export async function cambiarTallerAccion(_previo: EstadoCambiarTaller, formulario: FormData): Promise<EstadoCambiarTaller> {
  await exigirPerfil();
  if (!(await soyAdmin())) return { error: NO_DISPONIBLE };
  const id = String(formulario.get('tallerId') ?? '');
  if (!esIdValido(id)) return { error: 'Ese taller no existe.' };
  if (!(await cambiarActivoTaller(id, formulario.get('activo') === 'si'))) return { error: 'No pudimos cambiar el taller. Probá otra vez.' };
  refresh();
  return {};
}
