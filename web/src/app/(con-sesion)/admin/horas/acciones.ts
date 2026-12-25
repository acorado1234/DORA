'use server';
/**
 * ADMIN · HORAS DE DORA (acciones): agregar una hora a una zona y apagarla o encenderla.
 * Antes de escribir se revisa que quien pide sea admin; la base lo vuelve a revisar (RLS y el tope de 4 por zona).
 */
import { refresh } from 'next/cache';
import { cambiarActivaHoraDora, crearHoraDora } from '@/datos/horas-dora';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { esIdValido } from '@/dominio/ids';
import {
  prepararHoraDora, textoDeHoraDora, TOPE_DE_HORAS_POR_ZONA, validarHoraDora, type DatosHoraDora, type ErroresHoraDora,
} from '@/dominio/horas-dora';

export type EstadoCrearHora = { errores: ErroresHoraDora; datos?: DatosHoraDora; general?: string; creada?: string };
export type EstadoCambiarHora = { error?: string };

const NO_DISPONIBLE = 'Esta página no está disponible.';
const TOPE = `Esa zona ya tiene ${TOPE_DE_HORAS_POR_ZONA} horas activas. Apagá una antes.`;

function leerHoraDelFormulario(formulario: FormData): DatosHoraDora {
  const texto = (campo: string) => String(formulario.get(campo) ?? '');
  return prepararHoraDora({ zona: texto('zona'), diaSemana: texto('diaSemana'), hora: texto('hora') });
}

export async function crearHoraAccion(_previo: EstadoCrearHora, formulario: FormData): Promise<EstadoCrearHora> {
  await exigirPerfil();
  const datos = leerHoraDelFormulario(formulario);
  if (!(await soyAdmin())) return { errores: {}, datos, general: NO_DISPONIBLE };
  const errores = validarHoraDora(datos);
  if (Object.keys(errores).length > 0) return { errores, datos };
  const resultado = await crearHoraDora(datos);
  if (resultado === 'repetida') return { errores: { hora: 'Esa hora ya está en esa zona. Si está apagada, encendela en la lista.' }, datos };
  if (resultado === 'tope') return { errores: {}, datos, general: TOPE };
  if (resultado === 'error') return { errores: {}, datos, general: 'No pudimos guardar la hora. Probá otra vez en un momento.' };
  refresh();
  return { errores: {}, creada: `${textoDeHoraDora(datos)} en ${datos.zona}` };
}

export async function cambiarHoraAccion(_previo: EstadoCambiarHora, formulario: FormData): Promise<EstadoCambiarHora> {
  await exigirPerfil();
  if (!(await soyAdmin())) return { error: NO_DISPONIBLE };
  const id = String(formulario.get('horaId') ?? '');
  if (!esIdValido(id)) return { error: 'Esa hora no existe.' };
  const resultado = await cambiarActivaHoraDora(id, formulario.get('activa') === 'si');
  if (resultado === 'tope') return { error: TOPE };
  if (resultado === 'error') return { error: 'No pudimos cambiar la hora. Probá otra vez.' };
  refresh();
  return {};
}
