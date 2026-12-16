'use server';
/**
 * BIENVENIDA (acción): crea el perfil después de entrar por primera vez.
 * Valida con las mismas reglas de dominio/perfiles.ts y escribe vía datos/ (la base vuelve a validar).
 */
import { redirect } from 'next/navigation';
import { anotarOrigen } from '@/datos/origen';
import { crearPerfil } from '@/datos/perfiles';
import { borrarDestino, exigirUsuario, leerDestino } from '@/datos/sesion';
import { destinoAlTerminarPerfil } from '@/dominio/invitar-salidas';
import { leerPerfilDelFormulario, validarPerfil, type EstadoFormularioPerfil } from '@/dominio/perfiles';

export async function guardarPerfil(_previo: EstadoFormularioPerfil, formulario: FormData): Promise<EstadoFormularioPerfil> {
  const usuario = await exigirUsuario();
  const datos = leerPerfilDelFormulario(formulario);
  const errores = validarPerfil(datos);
  if (Object.keys(errores).length > 0) return { errores, datos };

  try {
    await crearPerfil(usuario.id, datos);
  } catch {
    return { errores: {}, datos, general: 'No pudimos guardar tu perfil. Probá otra vez en un momento.' };
  }
  await anotarOrigen(usuario.id);
  // Si llegó por unas ganas antes de tener cuenta, vuelve a esas ganas; si no, el paso opcional de Mis salidas.
  const destino = await leerDestino();
  if (destino) await borrarDestino();
  redirect(destinoAlTerminarPerfil(destino));
}
