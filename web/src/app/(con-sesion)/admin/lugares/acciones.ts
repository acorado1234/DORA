'use server';
/**
 * ADMIN · LUGARES (acciones): agregar un lugar al catálogo, apagarlo o encenderlo y marcarlo techado (plan B "Si llueve");
 * y "Hay mesa": cargar una mesa guardada en un lugar aprobado y quitarla.
 * Antes de escribir se revisa que quien pide sea admin; la base lo vuelve a revisar (RLS).
 */
import { refresh } from 'next/cache';
import { agregarHueco, quitarHueco } from '@/datos/huecos';
import { agregarLugar, cambiarActivoLugar, cambiarTechadoLugar, obtenerLugar, soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerLugarDelFormulario, prepararLugar, validarLugar, type DatosLugar, type ErroresLugar } from '@/dominio/lugares';
import { huecoDelFormulario, leerHuecoDelFormulario, problemaDelHueco, type DatosHueco } from '@/dominio/huecos';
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

/** Revisa que sea admin y que el lugar sea válido, y aplica `cambio`; el error que ve la persona es siempre corto. */
async function cambiarUnLugar(formulario: FormData, cambio: (id: string) => Promise<void>): Promise<EstadoCambiarLugar> {
  await exigirPerfil();
  if (!(await soyAdmin())) return { error: NO_DISPONIBLE };
  const id = String(formulario.get('lugarId') ?? '');
  if (!esIdValido(id)) return { error: 'Ese lugar no existe.' };
  try {
    await cambio(id);
  } catch {
    return { error: 'No pudimos cambiar el lugar. Probá otra vez.' };
  }
  refresh();
  return {};
}

export async function cambiarLugarAccion(_previo: EstadoCambiarLugar, formulario: FormData): Promise<EstadoCambiarLugar> {
  return cambiarUnLugar(formulario, (id) => cambiarActivoLugar(id, formulario.get('activo') === 'si'));
}

export async function cambiarTechadoAccion(_previo: EstadoCambiarLugar, formulario: FormData): Promise<EstadoCambiarLugar> {
  return cambiarUnLugar(formulario, (id) => cambiarTechadoLugar(id, formulario.get('techado') === 'si'));
}

export type EstadoAgregarHueco = { datos?: DatosHueco; error?: string; agregado?: string };

export async function agregarHuecoAccion(_previo: EstadoAgregarHueco, formulario: FormData): Promise<EstadoAgregarHueco> {
  await exigirPerfil();
  const datos = leerHuecoDelFormulario(formulario);
  if (!(await soyAdmin())) return { datos, error: NO_DISPONIBLE };
  const lugar = esIdValido(datos.lugarId) ? await obtenerLugar(datos.lugarId) : null;
  const hueco = huecoDelFormulario(datos, lugar?.estado ?? 'rechazado');
  const problema = problemaDelHueco(hueco);
  if (problema || !lugar) return { datos, error: problema ?? 'Elegí un lugar que ya esté en el catálogo.' };
  const { error } = await agregarHueco({ lugarId: lugar.id, iniciaEn: hueco.iniciaEn, cupo: hueco.cupo, nota: hueco.nota });
  if (error) return { datos, error };
  refresh();
  return { agregado: lugar.nombre };
}

export async function quitarHuecoAccion(_previo: EstadoCambiarLugar, formulario: FormData): Promise<EstadoCambiarLugar> {
  await exigirPerfil();
  if (!(await soyAdmin())) return { error: NO_DISPONIBLE };
  const id = String(formulario.get('huecoId') ?? '');
  if (!esIdValido(id)) return { error: 'Esa mesa no existe.' };
  try {
    await quitarHueco(id);
  } catch {
    return { error: 'No pudimos quitar la mesa. Probá otra vez.' };
  }
  refresh();
  return {};
}
