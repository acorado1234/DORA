'use server';
/**
 * INICIO (acciones): "Me gustaría" en Cerca. Un toque anota una idea del catálogo en tu zona y otro la quita.
 * El primer toque de quien no tiene zona la guarda en su perfil. La base revisa 18+, el tope y que sea lo propio.
 * "Hace un mes": la X guarda que esa tarjeta no vuelva (tarjetas_cerradas, solo lo propio).
 */
import { refresh } from 'next/cache';
import { cerrarTarjeta } from '@/datos/hace-un-mes';
import { marcarIdea, quitarIdea } from '@/datos/me-gustaria';
import { guardarMiZona } from '@/datos/perfiles';
import { exigirPerfil } from '@/datos/sesion';
import { buscarIdea } from '@/dominio/ideas';
import { esIdValido } from '@/dominio/ids';
import { leerZona } from '@/dominio/zonas';

export type ToqueMeGustaria = { idea: string; zona: string; marcar: boolean; guardarZona?: boolean };

export async function meGustariaAccion(toque: ToqueMeGustaria): Promise<{ error?: string }> {
  const { perfil } = await exigirPerfil();
  const zona = leerZona(toque.zona);
  if (!zona || !buscarIdea(toque.idea)) return { error: 'Elegí una opción de la lista.' };
  if (!perfil.esAdulto) return { error: 'Esto es para mayores de 18. Lo tuyo va por tu institución.' };
  try {
    if (toque.guardarZona) await guardarMiZona(perfil.id, zona);
    const aviso = toque.marcar ? await marcarIdea(toque.idea, zona) : await quitarIdea(perfil.id, toque.idea, zona);
    refresh();
    return aviso ? { error: aviso } : {};
  } catch {
    return { error: 'No pudimos guardarlo. Probá otra vez en un momento.' };
  }
}

export type EstadoCerrarTarjeta = { error?: string };

/** "Hace un mes" → la X: no volver a mostrar el recuerdo de ese encuentro. */
export async function cerrarHaceUnMesAccion(_previo: EstadoCerrarTarjeta, formulario: FormData): Promise<EstadoCerrarTarjeta> {
  await exigirPerfil();
  const eventoId = String(formulario.get('eventoId') ?? '');
  if (!esIdValido(eventoId)) return { error: 'No encontramos ese encuentro.' };
  try {
    await cerrarTarjeta('hace_un_mes', eventoId);
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return {};
}
