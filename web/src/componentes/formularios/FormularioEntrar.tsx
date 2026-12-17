'use client';
/**
 * FORMULARIO ENTRAR: "Continuar con Google" arriba (lo más fácil) y, abajo, entrar con el correo.
 * Al mandar el correo: si ya trae código, cambia a FormularioCodigo; si no, a CorreoEnviado (solo enlace).
 */
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { entrarConGoogle, enviarEnlace, type EstadoEntrar } from '@/app/entrar/acciones';
import { CORREO_TRAE_CODIGO } from '@/dominio/acceso';
import { FormularioCodigo } from './FormularioCodigo';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoEntrar = { estado: 'inicial' };

const AVISOS: Record<string, string> = {
  enlace: CORREO_TRAE_CODIGO
    ? 'Ese enlace no se pudo abrir: ya se usó o se abrió en otro navegador. Entrá con Google o pedí un código nuevo.'
    : 'Ese enlace no se pudo abrir: ya se usó o se abrió en otro navegador. Entrá con Google o pedí uno nuevo y abrilo aquí mismo.',
  google: 'No se pudo entrar con Google. Probá otra vez o usá tu correo.',
};

/** Mientras el correo solo trae enlace: avisa que hay que abrirlo en este mismo navegador. */
function CorreoEnviado({ correo }: { correo: string }) {
  return (
    <div className={ui.tarjeta} role="status">
      <p className={ui.titulo}>Revisá tu correo</p>
      <p>
        Te mandamos un enlace a <b>{correo}</b>. Abrilo en este mismo navegador para entrar.
      </p>
      <p className={ui.nota}>
        Si tu correo lo abre en otra app y no te deja entrar, usá «Continuar con Google». Si no llega, buscá en spam o promociones.{' '}
        <a href="/entrar">Usar otro correo</a>
      </p>
    </div>
  );
}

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
  const busqueda = useSearchParams();
  const aviso = AVISOS[busqueda.get('error') ?? ''];
  const paraQueEntra = (
    <>
      <input type="hidden" name="para" value={busqueda.get('para') ?? ''} />
      <input type="hidden" name="idea" value={busqueda.get('idea') ?? ''} />
    </>
  );

  if (resultado.estado === 'enviado' && resultado.correo) {
    return CORREO_TRAE_CODIGO ? <FormularioCodigo correo={resultado.correo} /> : <CorreoEnviado correo={resultado.correo} />;
  }

  return (
    <div className={ui.tarjeta}>
      <div>
        <p className={ui.titulo}>Entrar a DORA</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Con Google o con un correo. Sin contraseñas.</p>
      </div>
      {aviso && <p className={ui.error} role="alert">{aviso}</p>}

      <form action={entrarConGoogle}>
        {paraQueEntra}
        <BotonGoogle />
      </form>

      <p className={ui.separador}><span>o con tu correo</span></p>

      <form action={accion} className={ui.campo} noValidate>
        {paraQueEntra}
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
          {enviando ? 'Mandando…' : CORREO_TRAE_CODIGO ? 'Mandarme un código' : 'Mandarme el enlace'}
        </button>
      </form>
    </div>
  );
}
