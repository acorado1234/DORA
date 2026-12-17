'use server';
/**
 * ENTRAR (acciones): tres formas de entrar, ninguna con contraseña.
 *  1. Google: un toque y listo. Es la principal.
 *  2. Correo: llega un enlace (y un código de 6 dígitos cuando CORREO_TRAE_CODIGO sea true).
 *  3. Código: se escribe en esta misma pantalla, así sirve aunque el correo se abra en otro navegador.
 *     Queda listo para cuando haya SMTP propio; ver CORREO_TRAE_CODIGO en dominio/acceso.ts.
 * Si la persona es nueva, Supabase crea su cuenta; si ya existe, entra a la misma (mismo correo = misma cuenta).
 */
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { guardarDestino, leerDestino } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { crearClienteServidor } from '@/datos/supabase/servidor';
import { destinoAlEntrar, esCodigoValido, esCorreoValido, limpiarCodigo, limpiarCorreo } from '@/dominio/acceso';

export type EstadoEntrar = { estado: 'inicial' | 'enviado' | 'error'; mensaje?: string; correo?: string };
export type EstadoCodigo = { mensaje?: string };

const SIN_BASE = 'DORA no está lista para entrar en este momento. Probá otra vez en unos minutos.';

/** Adonde vuelve la persona después de Google o del enlace del correo. */
async function urlDeRegreso(): Promise<string> {
  return `${(await headers()).get('origin') ?? ''}/auth/confirmar`;
}

function esDemasiadosIntentos(error: { status?: number; message: string }): boolean {
  return error.status === 429 || /rate/i.test(error.message);
}

/** Si venía a armar sus ganas (?para=nuevas, con o sin &idea=), lo recuerda para volver ahí al terminar de entrar. */
async function recordarParaQueEntra(formulario: FormData): Promise<void> {
  const destino = destinoAlEntrar(formulario.get('para'), formulario.get('idea'));
  if (destino) await guardarDestino(destino);
}

export async function entrarConGoogle(formulario: FormData): Promise<void> {
  if (!leerConfigSupabase()) redirect('/entrar?error=google');
  await recordarParaQueEntra(formulario);
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: await urlDeRegreso(), queryParams: { prompt: 'select_account' } },
  });
  redirect(error || !data.url ? '/entrar?error=google' : data.url);
}

export async function enviarEnlace(_previo: EstadoEntrar, formulario: FormData): Promise<EstadoEntrar> {
  const correo = limpiarCorreo(formulario.get('correo'));
  if (!esCorreoValido(correo)) return { estado: 'error', mensaje: 'Revisá tu correo: parece incompleto.', correo };
  if (!leerConfigSupabase()) return { estado: 'error', mensaje: SIN_BASE, correo };
  await recordarParaQueEntra(formulario);

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithOtp({
    email: correo,
    options: { emailRedirectTo: await urlDeRegreso(), shouldCreateUser: true },
  });
  if (error) {
    const mensaje = esDemasiadosIntentos(error)
      ? 'Pediste varios correos seguidos. Esperá un minuto y probá de nuevo.'
      : 'No pudimos mandar el correo. Probá otra vez.';
    return { estado: 'error', mensaje, correo };
  }
  return { estado: 'enviado', correo };
}

export async function verificarCodigo(_previo: EstadoCodigo, formulario: FormData): Promise<EstadoCodigo> {
  const correo = limpiarCorreo(formulario.get('correo'));
  const codigo = limpiarCodigo(formulario.get('codigo'));
  if (!esCorreoValido(correo)) return { mensaje: 'Volvé a escribir tu correo y pedí otro código.' };
  if (!esCodigoValido(codigo)) return { mensaje: 'El código son 6 números. Revisalo.' };
  if (!leerConfigSupabase()) return { mensaje: SIN_BASE };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.verifyOtp({ email: correo, token: codigo, type: 'email' });
  if (error) {
    return {
      mensaje: esDemasiadosIntentos(error)
        ? 'Probaste muchas veces. Esperá un minuto.'
        : 'Ese código no sirve o ya venció. Usá el del último correo que te llegó.',
    };
  }
  redirect((await leerDestino()) ?? '/inicio');
}
