'use server';
/**
 * EVENTOS (acciones): crear un evento desde una comunidad nacida, apuntarse y salirse.
 * Validan con dominio/ y escriben vía datos/. La base vuelve a revisar todo (reglas de fuego).
 */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { obtenerComunidad } from '@/datos/comunidades';
import { cancelarInscripcion, crearEvento, inscribirme, tienePresencialAprobado } from '@/datos/eventos';
import { exigirPerfil } from '@/datos/sesion';
import { nacio } from '@/dominio/comunidades';
import { esIdValido } from '@/dominio/ids';
import { prepararEvento, validarEvento, type DatosEvento, type ErroresEvento } from '@/dominio/eventos';

export type EstadoCrearEvento = { errores: ErroresEvento; datos?: DatosEvento; general?: string };

const CAMPOS: (keyof DatosEvento)[] = [
  'titulo', 'descripcion', 'modalidad', 'fecha', 'hora', 'duracionMin', 'minimo', 'maximo', 'lugarId', 'detalleLugar', 'enlace', 'proposito',
];

function leerEvento(formulario: FormData): DatosEvento {
  return Object.fromEntries(CAMPOS.map((c) => [c, String(formulario.get(c) ?? '')])) as DatosEvento;
}

export async function crearEventoAccion(_previo: EstadoCrearEvento, formulario: FormData): Promise<EstadoCrearEvento> {
  const { perfil } = await exigirPerfil();
  const datos = prepararEvento(leerEvento(formulario));
  const comunidad = await obtenerComunidad(String(formulario.get('slug') ?? ''));
  if (!comunidad || !nacio(comunidad)) {
    return { errores: {}, datos, general: 'Las ganas se abren en comunidades que ya nacieron.' };
  }

  const pideProposito = datos.modalidad === 'presencial' && !(await tienePresencialAprobado(perfil.id));
  const errores = validarEvento(datos, { pideProposito });
  if (Object.keys(errores).length > 0) return { errores, datos };

  let id: string;
  try {
    id = await crearEvento(comunidad.id, datos);
  } catch {
    return { errores: {}, datos, general: 'No se pudieron publicar las ganas. ¿Seguís en la comunidad? Probá otra vez.' };
  }
  // Quien organiza va. Si el evento espera revisión, la base no deja apuntarse todavía: la base lo apunta al aprobarse.
  await inscribirme(id);
  redirect(`/eventos/${id}`);
}

function idDelFormulario(formulario: FormData): string {
  const id = String(formulario.get('eventoId') ?? '');
  if (!esIdValido(id)) throw new Error('Evento inválido.');
  return id;
}

export type EstadoVoy = { error?: string };

export async function voyAccion(_previo: EstadoVoy, formulario: FormData): Promise<EstadoVoy> {
  await exigirPerfil();
  const error = await inscribirme(idDelFormulario(formulario));
  if (error) return { error };
  refresh();
  return {};
}

export async function yaNoVoyAccion(formulario: FormData): Promise<void> {
  const { perfil } = await exigirPerfil();
  await cancelarInscripcion(idDelFormulario(formulario), perfil.id);
  refresh();
}
