'use server';
/**
 * EDITAR PERFIL (acción): cambia nombre, quién sos, intereses y tu zona (opcional). La confirmación de 18+ no se toca.
 * Valida con dominio/perfiles.ts y escribe vía datos/; al guardar vuelve a inicio con un aviso.
 * MIS SALIDAS (acciones): crear una salida y subirle fotos de a una (cada foto ya viene preparada del teléfono).
 * BORRAR MI CUENTA (s45-2): solo si escribió BORRAR; al terminar, a Para vos sin sesión con el aviso.
 */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { borrarMiCuenta } from '@/datos/cuenta';
import { crearSalida, misLlegadasParaSalidas, subirFotoDeSalida } from '@/datos/mis-salidas';
import { actualizarPerfil, guardarMiZona } from '@/datos/perfiles';
import { exigirPerfil } from '@/datos/sesion';
import { confirmoBorrar } from '@/dominio/cuenta';
import { leerPerfilDelFormulario, validarCambiosPerfil, type EstadoFormularioPerfil } from '@/dominio/perfiles';
import { esIdValido } from '@/dominio/ids';
import { BYTES_MAXIMOS_RECUERDO, esTipoDeFoto } from '@/dominio/recuerdos';
import { diaDeSalida, encuentroDeLaSalida, tituloDeSalida } from '@/dominio/salidas';
import { leerZona } from '@/dominio/zonas';

export async function editarPerfil(_previo: EstadoFormularioPerfil, formulario: FormData): Promise<EstadoFormularioPerfil> {
  const { usuario } = await exigirPerfil();
  const { nombre, rol, intereses } = leerPerfilDelFormulario(formulario);
  const zona = leerZona(formulario.get('zona'));
  const datos = { nombre, rol, intereses, zona };
  const errores = validarCambiosPerfil(datos);
  if (Object.keys(errores).length > 0) return { errores, datos };

  try {
    await actualizarPerfil(usuario.id, datos);
    await guardarMiZona(usuario.id, zona);
  } catch {
    return { errores: {}, datos, general: 'No pudimos guardar los cambios. Probá otra vez en un momento.' };
  }
  redirect('/inicio?perfil=guardado');
}

export type ResultadoSalida = { salidaId?: string; error?: string };
export type ResultadoFoto = { error?: string };

/** Crea una salida propia con su título y su día (o sin fecha). Si ese día llegó a unas ganas de DORA, la liga a ese encuentro. */
export async function crearSalidaAccion(titulo: string, dia: string | null): Promise<ResultadoSalida> {
  const { perfil } = await exigirPerfil();
  const limpio = tituloDeSalida(titulo);
  if (!limpio) return { error: 'Ponele un título de 1 a 80 letras.' };
  const fecha = diaDeSalida(dia);
  try {
    const eventoId = fecha ? encuentroDeLaSalida(fecha, await misLlegadasParaSalidas(perfil.id)) : null;
    return { salidaId: await crearSalida(limpio, fecha, eventoId) };
  } catch {
    return { error: 'No pudimos guardar la salida. Probá otra vez en un momento.' };
  }
}

/** Sube una foto (ya sin EXIF ni GPS) a una salida propia. La base revisa que la salida sea tuya. */
export async function subirFotoDeSalidaAccion(formulario: FormData): Promise<ResultadoFoto> {
  const { perfil } = await exigirPerfil();
  const salidaId = String(formulario.get('salidaId') ?? '');
  const orden = Number(formulario.get('orden'));
  const foto = formulario.get('foto');
  if (!esIdValido(salidaId) || !Number.isInteger(orden) || orden < 0 || orden > 999) return { error: 'No entendimos a qué salida va.' };
  if (!(foto instanceof Blob) || foto.size === 0 || !esTipoDeFoto(foto.type)) return { error: 'Esa foto no se pudo preparar.' };
  if (foto.size > BYTES_MAXIMOS_RECUERDO) return { error: 'Una foto pesa más de 1 MB.' };
  try {
    await subirFotoDeSalida(perfil.id, salidaId, foto, foto.type, orden);
  } catch {
    return { error: 'Una foto no se pudo subir.' };
  }
  return {};
}

/** Al terminar la tanda, el perfil se vuelve a leer para mostrar las salidas nuevas. */
export async function terminarSubidaDeSalidasAccion(): Promise<void> {
  await exigirPerfil();
  refresh();
}

export type EstadoBorrarCuenta = { error?: string };

/** Borra la cuenta de quien la pide, para siempre. Vuelve a revisar la palabra aunque el botón ya lo hizo. */
export async function borrarMiCuentaAccion(_previo: EstadoBorrarCuenta, formulario: FormData): Promise<EstadoBorrarCuenta> {
  const { perfil } = await exigirPerfil();
  if (!confirmoBorrar(formulario.get('palabra'))) return { error: 'Escribí BORRAR para confirmar.' };
  try {
    await borrarMiCuenta(perfil.id);
  } catch {
    return { error: 'No pudimos terminar de borrar tu cuenta: todavía sigue abierta. Probá otra vez en un momento.' };
  }
  redirect('/?cuenta=borrada');
}
