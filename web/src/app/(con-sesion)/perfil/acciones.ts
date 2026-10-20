'use server';
/**
 * EDITAR PERFIL (acción): cambia nombre, quién sos e intereses. La confirmación de 18+ no se toca.
 * Valida con dominio/perfiles.ts y escribe vía datos/; al guardar vuelve a inicio con un aviso.
 */
import { redirect } from 'next/navigation';
import { actualizarPerfil } from '@/datos/perfiles';
import { exigirPerfil } from '@/datos/sesion';
import { leerPerfilDelFormulario, validarCambiosPerfil, type EstadoFormularioPerfil } from '@/dominio/perfiles';

export async function editarPerfil(_previo: EstadoFormularioPerfil, formulario: FormData): Promise<EstadoFormularioPerfil> {
  const { usuario } = await exigirPerfil();
  const { nombre, rol, intereses } = leerPerfilDelFormulario(formulario);
  const datos = { nombre, rol, intereses };
  const errores = validarCambiosPerfil(datos);
  if (Object.keys(errores).length > 0) return { errores, datos };

  try {
    await actualizarPerfil(usuario.id, datos);
  } catch {
    return { errores: {}, datos, general: 'No pudimos guardar los cambios. Probá otra vez en un momento.' };
  }
  redirect('/inicio?perfil=guardado');
}
