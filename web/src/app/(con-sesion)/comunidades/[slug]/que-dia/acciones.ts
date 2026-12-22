'use server';
/**
 * ¿QUÉ DÍA LES QUEDA? (acciones, s63-2): proponer 2 o 3 horarios y marcar los míos.
 * Validan con dominio/que-dia y escriben vía datos/que-dia; la base vuelve a revisarlo todo.
 */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { obtenerComunidad } from '@/datos/comunidades';
import { proponerDias, votarDias } from '@/datos/que-dia';
import { exigirPerfil } from '@/datos/sesion';
import { aFechaGuatemala } from '@/dominio/eventos';
import { esIdValido } from '@/dominio/ids';
import { OPCIONES_DE_DIA, validarVotacion, type ErroresDeVotacion } from '@/dominio/que-dia';

export type EstadoProponerDias = { errores: ErroresDeVotacion; general?: string; titulo?: string };

const texto = (form: FormData, campo: string) => String(form.get(campo) ?? '').trim();

/** Cada horario es una fila de día + hora; las vacías no cuentan, las a medias sí (para decir que falta algo). */
function horariosDelFormulario(form: FormData): (Date | null)[] {
  return Array.from({ length: OPCIONES_DE_DIA.maximo }, (_, i) => {
    const fecha = texto(form, `fecha${i + 1}`);
    const hora = texto(form, `hora${i + 1}`);
    if (!fecha && !hora) return undefined;
    return aFechaGuatemala(fecha, hora);
  }).filter((h) => h !== undefined);
}

export async function proponerDiasAccion(_antes: EstadoProponerDias, form: FormData): Promise<EstadoProponerDias> {
  const { perfil } = await exigirPerfil();
  const slug = texto(form, 'slug');
  const titulo = texto(form, 'titulo');
  if (!perfil.esAdulto) return { errores: {}, general: 'Esto es para mayores de 18. Lo tuyo va por tu institución.', titulo };
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) return { errores: {}, general: 'No encontramos esa comunidad.', titulo };
  const horarios = horariosDelFormulario(form);
  const errores = horarios.includes(null) ? { horarios: 'A un horario le falta el día o la hora.' } : validarVotacion(titulo, horarios);
  if (Object.keys(errores).length > 0) return { errores, titulo };
  try {
    const aviso = await proponerDias(comunidad.id, titulo, horarios as Date[]);
    if (aviso) return { errores: {}, general: aviso, titulo };
  } catch {
    return { errores: {}, general: 'No pudimos guardarla. Probá otra vez en un momento.', titulo };
  }
  redirect(`/comunidades/${comunidad.slug}#que-dia`);
}

export async function votarDiasAccion(votacionId: string, opciones: string[]): Promise<{ error?: string }> {
  await exigirPerfil();
  if (!esIdValido(votacionId) || !opciones.every(esIdValido)) return { error: 'Ese horario no es de esta votación.' };
  try {
    const aviso = await votarDias(votacionId, opciones);
    refresh();
    return aviso ? { error: aviso } : {};
  } catch {
    return { error: 'No pudimos guardar tu voto. Probá otra vez en un momento.' };
  }
}
