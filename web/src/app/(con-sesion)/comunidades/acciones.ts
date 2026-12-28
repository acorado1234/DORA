'use server';
/**
 * COMUNIDADES (acciones): crear, unirse (también con el enlace de un miembro), salir, publicar en el muro,
 * reportar, (quien la creó) ocultar lo ajeno del muro y (quien la organiza) decir "Ahora no" a "¿Seguimos?". Preparan y validan con dominio/
 * (los números salen como [número oculto]) y escriben vía datos/.
 * La base vuelve a revisar todo con RLS: aunque alguien llame estas acciones a mano,
 * no puede unir a otra persona ni crear comunidades con sello Oficial.
 */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { cambiarFormaDeEntrar, crearComunidad, editarComunidad, guardarRedes, obtenerComunidad, obtenerComunidadPorId, salir, unirme, unirmeConInvitacion } from '@/datos/comunidades';
import { decirAhoraNoSeguimos } from '@/datos/seguimos';
import { ocultarPublicacion, publicarEnMuro, reportarPublicacion } from '@/datos/publicaciones';
import { exigirPerfil, exigirUsuario, guardarDestino } from '@/datos/sesion';
import { entrarPara, esVistaPreviaDeComunidad } from '@/dominio/acceso';
import { comunidadesParaArmar, esFormaDeEntrar, prepararComunidad, validarComunidad, type DatosComunidad, type ErroresComunidad } from '@/dominio/comunidades';
import { leerLoQueViaja, rutaParaArmarEn, rutaParaElegirComunidad } from '@/dominio/desde-donde-armo';
import { esIdValido } from '@/dominio/ids';
import { limpiarRedes, type ErroresRedes, type Red } from '@/dominio/redes';
import { codigoInvitacionValido } from '@/dominio/invitaciones';
import { mensajeDeTopePorHora, motivoDeReporte, muroAbierto, prepararPublicacion, validarPublicacion, type DatosPublicacion, type ErroresPublicacion } from '@/dominio/publicaciones';

export type EstadoCrear = { errores: ErroresComunidad; datos?: DatosComunidad; general?: string };

function datosDelFormulario(formulario: FormData): DatosComunidad {
  return {
    nombre: String(formulario.get('nombre') ?? ''),
    area: String(formulario.get('area') ?? ''),
    descripcion: String(formulario.get('descripcion') ?? ''),
    color: String(formulario.get('color') ?? ''),
    formaDeEntrar: String(formulario.get('formaDeEntrar') ?? 'abierta'),
  };
}

export async function crearComunidadAccion(_previo: EstadoCrear, formulario: FormData): Promise<EstadoCrear> {
  await exigirPerfil();
  const datos = datosDelFormulario(formulario);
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

/** Quien creó la comunidad cambia nombre, de qué se trata, descripción o color. La base revisa quién lo pide. */
export async function editarComunidadAccion(_previo: EstadoCrear, formulario: FormData): Promise<EstadoCrear> {
  await exigirPerfil();
  const id = String(formulario.get('comunidadId') ?? '');
  const datos = datosDelFormulario(formulario);
  if (!esIdValido(id)) return { errores: {}, datos, general: 'No entendimos qué comunidad.' };
  const listos = prepararComunidad(datos);
  const errores = validarComunidad(listos);
  if (Object.keys(errores).length > 0) return { errores, datos };

  let slug: string;
  try {
    slug = await editarComunidad(id, listos);
  } catch {
    return { errores: {}, datos, general: 'Solo quien creó la comunidad la edita. Si sos vos, probá otra vez en un momento.' };
  }
  redirect(`/comunidades/${slug}`);
}

function idDelFormulario(formulario: FormData): string {
  const id = String(formulario.get('comunidadId') ?? '');
  if (!esIdValido(id)) throw new Error('No encontramos esa comunidad.');
  return id;
}

export async function unirmeAccion(formulario: FormData): Promise<void> {
  await exigirPerfil();
  await unirme(idDelFormulario(formulario));
  refresh();
}

/**
 * "Unirme y armarla" (página "+", sin comunidades): se une y sigue al formulario con lo que traía.
 * Vuelve a revisar que ahí se pueda armar ya; si cambió mientras miraba, regresa a elegir otra.
 */
export async function unirmeYArmarAccion(formulario: FormData): Promise<void> {
  const { perfil } = await exigirPerfil();
  const viaja = leerLoQueViaja(Object.fromEntries(formulario));
  const comunidad = await obtenerComunidadPorId(idDelFormulario(formulario));
  const sirve = comunidad && comunidadesParaArmar([comunidad], { areaDeLaIdea: null, intereses: [], esAdulto: perfil.esAdulto }).length > 0;
  if (!sirve) redirect(rutaParaElegirComunidad(viaja));
  await unirme(comunidad.id);
  redirect(rutaParaArmarEn(comunidad.slug, viaja));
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
  } catch (e) {
    return { errores: {}, datos, general: mensajeDeTopePorHora(e) ?? 'No pudimos publicar. ¿Seguís siendo parte de la comunidad? Probá otra vez.' };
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

/** `datos` vuelve lo escrito: React limpia el formulario al terminar y así no se pierde nada. */
export type EstadoRedes = { errores?: ErroresRedes; error?: string; guardado?: boolean; datos?: Record<Red, string> };

/** Quien creó la comunidad pone su Instagram, TikTok y web. Nunca un número ni un chat privado. */
export async function guardarRedesAccion(_previo: EstadoRedes, formulario: FormData): Promise<EstadoRedes> {
  await exigirPerfil();
  const id = String(formulario.get('comunidadId') ?? '');
  if (!esIdValido(id)) return { error: 'No encontramos esa comunidad.' };
  const datos = {
    instagram: String(formulario.get('instagram') ?? ''),
    tiktok: String(formulario.get('tiktok') ?? ''),
    web: String(formulario.get('web') ?? ''),
  };
  const limpias = limpiarRedes(datos);
  if ('errores' in limpias) return { errores: limpias.errores, datos };
  try {
    await guardarRedes(id, limpias.redes);
  } catch {
    return { error: 'Solo quien creó la comunidad pone sus redes. Si sos vos, probá otra vez en un momento.', datos };
  }
  refresh();
  const { instagram, tiktok, web } = limpias.redes;
  return { guardado: true, datos: { instagram: instagram ?? '', tiktok: tiktok ?? '', web: web ?? '' } };
}

export type EstadoReportar = { error?: string; enviado?: boolean };

/** Reporta una publicación del muro. Nadie ve quién reportó, salvo el equipo de DORA. */
export async function reportarAccion(_previo: EstadoReportar, formulario: FormData): Promise<EstadoReportar> {
  await exigirPerfil();
  const id = String(formulario.get('objetoId') ?? '');
  const motivo = motivoDeReporte(formulario.get('motivo'));
  if (!esIdValido(id)) return { error: 'No entendimos qué reportar.' };
  if (!motivo) return { error: 'Elegí por qué.' };
  try {
    await reportarPublicacion(id, motivo);
  } catch (e) {
    return { error: mensajeDeTopePorHora(e) ?? 'No se pudo mandar. Probá otra vez en un momento.' };
  }
  return { enviado: true };
}

/** Quien creó la comunidad oculta una publicación ajena de su muro. La base revisa quién lo pide. */
export async function ocultarPublicacionAccion(publicacionId: string): Promise<void> {
  await exigirPerfil();
  if (!esIdValido(publicacionId)) return;
  await ocultarPublicacion(publicacionId).catch(() => undefined);
  refresh();
}

/** Sin cuenta, desde la vista previa: guarda adónde volver (con el código de quien invitó) y lleva a entrar. */
export async function entrarAComunidadSinCuentaAccion(formulario: FormData): Promise<void> {
  const ruta = `/comunidades/${String(formulario.get('slug') ?? '')}`;
  const de = formulario.get('de');
  const destino = `${ruta}${codigoInvitacionValido(de) ? `?de=${de}` : ''}`;
  if (esVistaPreviaDeComunidad(ruta)) await guardarDestino(destino);
  redirect(entrarPara(destino));
}

export type EstadoAhoraNoSeguimos = { error?: string };

/** "¿Seguimos?" → "Ahora no": esconde la tarjeta una semana; con dos seguidos DORA ofrece que lo arme otra persona. */
export async function ahoraNoSeguimosAccion(_previo: EstadoAhoraNoSeguimos, formulario: FormData): Promise<EstadoAhoraNoSeguimos> {
  await exigirPerfil();
  const comunidadId = String(formulario.get('comunidadId') ?? '');
  if (!esIdValido(comunidadId)) return { error: 'No encontramos la comunidad.' };
  try {
    await decirAhoraNoSeguimos(comunidadId);
  } catch {
    return { error: 'No se pudo guardar. Probá otra vez.' };
  }
  refresh();
  return {};
}
