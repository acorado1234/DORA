'use server';
/**
 * FEED (acciones): me gusta y seguir (sin cuenta, llevan a entrar y vuelven a "Para vos"),
 * publicar fotos en el perfil de una comunidad (de a una, ya preparadas en el teléfono)
 * y la tarjeta de la persona (frase y fotos). Validan con dominio/feed.ts y escriben vía datos/feed.ts;
 * la base vuelve a revisar todo con RLS.
 */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  borrarPublicacionPropia, cambiarMeGusta, cambiarSeguir, crearPublicacionDePerfil, guardarFrase, quitarFotoDePerfil,
  subirFotoDePerfil, subirFotoDePublicacion,
} from '@/datos/feed';
import { exigirPerfil, guardarDestino, obtenerUsuario } from '@/datos/sesion';
import { entrarPara } from '@/dominio/acceso';
import { errorAlPublicarFotos, FOTOS_DE_PERFIL, FOTOS_POR_PUBLICACION, prepararFrase, prepararTextoDeFoto } from '@/dominio/feed';
import { esIdValido } from '@/dominio/ids';
import { mensajeDeTopePorHora } from '@/dominio/publicaciones';
import { BYTES_MAXIMOS_RECUERDO, esTipoDeFoto } from '@/dominio/recuerdos';

/** Sin cuenta: guarda que vuelva a "Para vos" y lleva a entrar. */
async function pedirCuenta(): Promise<never> {
  await guardarDestino('/');
  redirect(entrarPara('/'));
}

async function exigirCuentaParaTocar() {
  if (!(await obtenerUsuario())) await pedirCuenta();
  return exigirPerfil();
}

export async function meGustaAccion(publicacionId: string, darlo: boolean): Promise<{ error?: string }> {
  const { perfil } = await exigirCuentaParaTocar();
  if (!esIdValido(publicacionId)) return { error: 'No encontramos esa publicación.' };
  try {
    await cambiarMeGusta(publicacionId, darlo, perfil.id);
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  return {};
}

export async function seguirAccion(comunidadId: string, seguir: boolean): Promise<{ error?: string }> {
  const { perfil } = await exigirCuentaParaTocar();
  if (!esIdValido(comunidadId)) return { error: 'No encontramos esa comunidad.' };
  try {
    await cambiarSeguir(comunidadId, seguir, perfil.id);
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return {};
}

export type ResultadoPublicar = { publicacionId?: string; error?: string };

/** Paso 1 de publicar: la publicación con su texto (opcional). Las fotos suben después, de a una. */
export async function empezarPublicacionAccion(comunidadId: string, texto: string, fotos: number): Promise<ResultadoPublicar> {
  await exigirPerfil();
  if (!esIdValido(comunidadId)) return { error: 'No encontramos esa comunidad.' };
  const error = errorAlPublicarFotos(fotos, texto);
  if (error) return { error };
  try {
    return { publicacionId: await crearPublicacionDePerfil(comunidadId, prepararTextoDeFoto(texto)) };
  } catch (e) {
    return { error: mensajeDeTopePorHora(e) ?? 'No pudimos publicar. ¿Seguís siendo parte de la comunidad? Probá otra vez.' };
  }
}

export async function subirFotoDePublicacionAccion(formulario: FormData): Promise<{ error?: string }> {
  await exigirPerfil();
  const comunidadId = String(formulario.get('comunidadId') ?? '');
  const publicacionId = String(formulario.get('publicacionId') ?? '');
  const orden = Number(formulario.get('orden'));
  const foto = formulario.get('foto');
  if (!esIdValido(comunidadId) || !esIdValido(publicacionId) || !Number.isInteger(orden) || orden < 0 || orden >= FOTOS_POR_PUBLICACION) {
    return { error: 'No entendimos a qué publicación va.' };
  }
  if (!(foto instanceof Blob) || foto.size === 0 || !esTipoDeFoto(foto.type)) return { error: 'Esa foto no se pudo preparar.' };
  if (foto.size > BYTES_MAXIMOS_RECUERDO) return { error: 'Una foto pesa más de 1 MB.' };
  try {
    await subirFotoDePublicacion(comunidadId, publicacionId, foto, foto.type, orden);
  } catch {
    return { error: 'Una foto no se pudo subir.' };
  }
  return {};
}

/** Paso 3: si ninguna foto subió, la publicación se borra (no queda vacía). Luego se vuelve a leer la página. */
export async function terminarPublicacionAccion(publicacionId: string, subidas: number): Promise<void> {
  await exigirPerfil();
  if (subidas === 0 && esIdValido(publicacionId)) await borrarPublicacionPropia(publicacionId);
  refresh();
}

export type EstadoFrase = { guardada?: boolean; error?: string };

export async function guardarFraseAccion(_previo: EstadoFrase, formulario: FormData): Promise<EstadoFrase> {
  const { perfil } = await exigirPerfil();
  try {
    await guardarFrase(perfil.id, prepararFrase(String(formulario.get('frase') ?? '')));
  } catch {
    return { error: 'No pudimos guardar la frase. Probá otra vez.' };
  }
  refresh();
  return { guardada: true };
}

export async function subirFotoDePerfilAccion(formulario: FormData): Promise<{ error?: string }> {
  const { perfil } = await exigirPerfil();
  const orden = Number(formulario.get('orden'));
  const foto = formulario.get('foto');
  if (!Number.isInteger(orden) || orden < 0 || orden >= FOTOS_DE_PERFIL) return { error: `Tu perfil lleva hasta ${FOTOS_DE_PERFIL} fotos.` };
  if (!(foto instanceof Blob) || foto.size === 0 || !esTipoDeFoto(foto.type)) return { error: 'Esa foto no se pudo preparar.' };
  if (foto.size > BYTES_MAXIMOS_RECUERDO) return { error: 'La foto pesa más de 1 MB.' };
  try {
    await subirFotoDePerfil(perfil.id, foto, foto.type, orden);
  } catch {
    return { error: `No se pudo subir. Tu perfil lleva hasta ${FOTOS_DE_PERFIL} fotos.` };
  }
  refresh();
  return {};
}

export async function quitarFotoDePerfilAccion(formulario: FormData): Promise<void> {
  await exigirPerfil();
  const fotoId = String(formulario.get('fotoId') ?? '');
  if (esIdValido(fotoId)) await quitarFotoDePerfil(fotoId);
  refresh();
}
