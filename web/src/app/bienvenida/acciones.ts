'use server';
/**
 * BIENVENIDA (acción): crea el perfil después de entrar por primera vez.
 * Valida con las mismas reglas de dominio/perfiles.ts y la base vuelve a validar (RLS + checks).
 */
import { redirect } from 'next/navigation';
import { exigirUsuario } from '@/datos/sesion';
import { crearClienteServidor } from '@/datos/supabase/servidor';
import { limpiarIntereses, limpiarNombre, validarPerfil, type DatosPerfil, type ErroresPerfil } from '@/dominio/perfiles';

export type EstadoPerfil = { errores: ErroresPerfil; datos?: DatosPerfil; general?: string };

export async function guardarPerfil(_previo: EstadoPerfil, formulario: FormData): Promise<EstadoPerfil> {
  const usuario = await exigirUsuario();
  const datos: DatosPerfil = {
    nombre: limpiarNombre(String(formulario.get('nombre') ?? '')),
    rol: String(formulario.get('rol') ?? ''),
    intereses: limpiarIntereses(formulario.getAll('intereses').map(String)),
    mayorDeEdad: formulario.get('mayorDeEdad') === 'si',
  };
  const errores = validarPerfil(datos);
  if (Object.keys(errores).length > 0) return { errores, datos };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.from('perfiles').insert({
    id: usuario.id,
    nombre: datos.nombre,
    rol: datos.rol,
    intereses: datos.intereses,
    confirmo_mayoria_en: new Date().toISOString(),
  });
  if (error && error.code !== '23505') {
    return { errores: {}, datos, general: 'No pudimos guardar tu perfil. Probá otra vez en un momento.' };
  }
  redirect('/inicio');
}
