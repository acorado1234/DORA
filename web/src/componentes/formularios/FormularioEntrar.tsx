'use client';
/**
 * FORMULARIO ENTRAR: "Continuar con Google" arriba (lo más fácil) y, abajo, entrar con el correo.
 * Al mandar el correo cambia a FormularioCodigo para escribir los 6 dígitos ahí mismo.
 */
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { entrarConGoogle, enviarEnlace, type EstadoEntrar } from '@/app/entrar/acciones';
import { FormularioCodigo } from './FormularioCodigo';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoEntrar = { estado: 'inicial' };

const AVISOS: Record<string, string> = {
  enlace: 'Ese enlace no se pudo abrir: ya se usó o se abrió en otro navegador. Entrá con Google o pedí un código nuevo.',
  google: 'No se pudo entrar con Google. Probá otra vez o usá tu correo.',
};

function BotonGoogle() {
  const { pending } = useFormStatus();
  return (
    <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="submit" disabled={pending}>
      {pending ? 'Abriendo Google…' : 'Continuar con Google'}
    </button>
  );
}

export function FormularioEntrar() {
  const [resultado, accion, enviando] = useActionState(enviarEnlace, INICIAL);
  const aviso = AVISOS[useSearchParams().get('error') ?? ''];

  if (resultado.estado === 'enviado' && resultado.correo) return <FormularioCodigo correo={resultado.correo} />;

  return (
    <div className={ui.tarjeta}>
      <div>
        <p className={ui.titulo}>Entrá a DORA</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Con tu cuenta de Google o con tu correo. Sin contraseñas.</p>
      </div>
      {aviso && <p className={ui.error} role="alert">{aviso}</p>}

      <form action={entrarConGoogle}>
        <BotonGoogle />
      </form>

      <p className={ui.separador}><span>o con tu correo</span></p>

      <form action={accion} className={ui.campo} noValidate>
        <label className={ui.etiqueta} htmlFor="correo">Tu correo</label>
        <input
          className={ui.entrada}
          id="correo"
          name="correo"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="tucorreo@gmail.com"
          defaultValue={resultado.correo}
          required
        />
        {resultado.estado === 'error' && <p className={ui.error} role="alert">{resultado.mensaje}</p>}
        <button className={`${ui.boton} ${ui.suave} ${ui.bloque}`} type="submit" disabled={enviando} style={{ marginTop: 4 }}>
          {enviando ? 'Mandando…' : 'Mandarme un código'}
        </button>
      </form>
    </div>
  );
}
