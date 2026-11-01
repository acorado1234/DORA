'use server';
/**
 * COMUNIDADES (acciones): crear, unirse (también con el enlace de un miembro), salir y publicar en el muro. Preparan y validan con dominio/
 * (los números salen como [número oculto]) y escriben vía datos/.
 * La base vuelve a revisar todo con RLS: aunque alguien llame estas acciones a mano,
 * no puede unir a otra persona ni crear comunidades con sello Oficial.
 */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { cambiarFormaDeEntrar, crearComunidad, obtenerComunidad, salir, unirme, unirmeConInvitacion } from '@/datos/comunidades';
import { publicarEnMuro } from '@/datos/publicaciones';
import { exigirPerfil, exigirUsuario } from '@/datos/sesion';
import { esFormaDeEntrar, prepararComunidad, validarComunidad, type DatosComunidad, type ErroresComunidad } from '@/dominio/comunidades';
import { esIdValido } from '@/dominio/ids';
import { codigoInvitacionValido } from '@/dominio/invitaciones';
import { muroAbierto, prepararPublicacion, validarPublicacion, type DatosPublicacion, type ErroresPublicacion } from '@/dominio/publicaciones';

export type EstadoCrear = { errores: ErroresComunidad; datos?: DatosComunidad; general?: string };

export async function crearComunidadAccion(_previo: EstadoCrear, formulario: FormData): Promise<EstadoCrear> {
  await exigirPerfil();
  const datos: DatosComunidad = {
    nombre: String(formulario.get('nombre') ?? ''),
    area: String(formulario.get('area') ?? ''),
    descripcion: String(formulario.get('descripcion') ?? ''),
    color: String(formulario.get('color') ?? ''),
    formaDeEntrar: String(formulario.get('formaDeEntrar') ?? 'abierta'),
  };
  const listos = prepararComunidad(datos);
  const errores = validarComunidad(listos);
  if (Object.keys(errores).length > 0) return { errores, datos };

  let slug: string;
  try {
    slug = await crearComunidad(listos);
  } catch {
    return { errores: {}, datos, general: 'No pudimos crear la comunidad. Probá otra vez en un momento.' };
  }
  redirect(`/comunidades/${slug}`);
}

function idDelFormulario(formulario: FormData): string {
  const id = String(formulario.get('comunidadId') ?? '');
  if (!esIdValido(id)) throw new Error('Comunidad inválida.');
  return id;
}

export async function unirmeAccion(formulario: FormData): Promise<void> {
  await exigirPerfil();
  await unirme(idDelFormulario(formulario));
  refresh();
}

/**
 * Entrar con el enlace de un miembro (comunidades "Con invitación"). La base revisa el código;
 * si ya no sirve, la página lo dice al recargar.
 */
export async function unirmeConInvitacionAccion(comunidadId: string, codigo: string): Promise<void> {
  await exigirPerfil();
  if (!esIdValido(comunidadId) || !codigoInvitacionValido(codigo)) return;
  await unirmeConInvitacion(comunidadId, codigo).catch(() => undefined);
  refresh();
}

export async function salirAccion(formulario: FormData): Promise<void> {
  const usuario = await exigirUsuario();
  await salir(idDelFormulario(formulario), usuario.id);
  refresh();
}

export type EstadoPublicar = { errores: ErroresPublicacion; datos?: DatosPublicacion; general?: string };

/** Publica en el muro. Si algo falla, devuelve lo escrito para que no se pierda. */
export async function publicarAccion(_previo: EstadoPublicar, formulario: FormData): Promise<EstadoPublicar> {
  await exigirPerfil();
  const datos: DatosPublicacion = { texto: String(formulario.get('texto') ?? ''), enlace: String(formulario.get('enlace') ?? '') };
  const lista = prepararPublicacion(datos);
  const errores = validarPublicacion(lista);
  if (Object.keys(errores).length > 0) return { errores, datos };

  const comunidad = await obtenerComunidad(String(formulario.get('slug') ?? ''));
  if (!comunidad || !muroAbierto(comunidad)) {
    return { errores: {}, datos, general: 'El muro se abre cuando la comunidad nace.' };
  }
  try {
    await publicarEnMuro(comunidad.id, lista);
  } catch {
    return { errores: {}, datos, general: 'No pudimos publicar. ¿Seguís siendo parte de la comunidad? Probá otra vez.' };
  }
  refresh();
  return { errores: {} };
}

export type EstadoForma = { error?: string; guardado?: boolean };

/** Quien creó la comunidad cambia cómo se entra. La base vuelve a revisar quién lo pide. */
export async function cambiarFormaAccion(_previo: EstadoForma, formulario: FormData): Promise<EstadoForma> {
  await exigirPerfil();
  const id = String(formulario.get('comunidadId') ?? '');
  const forma = String(formulario.get('formaDeEntrar') ?? '');
  if (!esIdValido(id) || !esFormaDeEntrar(forma)) return { error: 'Elegí cómo se entra.' };
  try {
    await cambiarFormaDeEntrar(id, forma);
  } catch {
    return { error: 'Solo quien creó la comunidad cambia cómo se entra.' };
  }
  refresh();
  return { guardado: true };
}
