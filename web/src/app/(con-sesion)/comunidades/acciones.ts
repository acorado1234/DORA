'use server';
/**
 * COMUNIDADES (acciones): crear, unirse y salir. Validan con dominio/ y escriben vía datos/.
 * La base vuelve a revisar todo con RLS: aunque alguien llame estas acciones a mano,
 * no puede unir a otra persona ni crear comunidades con sello Oficial.
 */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { crearComunidad, salir, unirme } from '@/datos/comunidades';
import { exigirPerfil, exigirUsuario } from '@/datos/sesion';
import { validarComunidad, type DatosComunidad, type ErroresComunidad } from '@/dominio/comunidades';

export type EstadoCrear = { errores: ErroresComunidad; datos?: DatosComunidad; general?: string };

export async function crearComunidadAccion(_previo: EstadoCrear, formulario: FormData): Promise<EstadoCrear> {
  await exigirPerfil();
  const datos: DatosComunidad = {
    nombre: String(formulario.get('nombre') ?? ''),
    area: String(formulario.get('area') ?? ''),
    descripcion: String(formulario.get('descripcion') ?? ''),
    color: String(formulario.get('color') ?? ''),
  };
  const errores = validarComunidad(datos);
  if (Object.keys(errores).length > 0) return { errores, datos };

  let slug: string;
  try {
    slug = await crearComunidad(datos);
  } catch {
    return { errores: {}, datos, general: 'No pudimos crear la comunidad. Probá otra vez en un momento.' };
  }
  redirect(`/comunidades/${slug}`);
}

function idDelFormulario(formulario: FormData): string {
  const id = String(formulario.get('comunidadId') ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Comunidad inválida.');
  return id;
}

export async function unirmeAccion(formulario: FormData): Promise<void> {
  await exigirPerfil();
  await unirme(idDelFormulario(formulario));
  refresh();
}

export async function salirAccion(formulario: FormData): Promise<void> {
  const usuario = await exigirUsuario();
  await salir(idDelFormulario(formulario), usuario.id);
  refresh();
}
