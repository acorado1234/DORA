'use client';
/**
 * FORMULARIO ENTRAR: pide el correo y muestra "revisá tu correo" al mandar el enlace.
 */
import { useActionState } from 'react';
import { useSearchParams } from 'next/navigation';
import { enviarEnlace, type EstadoEntrar } from '@/app/entrar/acciones';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoEntrar = { estado: 'inicial' };

export function FormularioEntrar() {
  const [resultado, accion, enviando] = useActionState(enviarEnlace, INICIAL);
  const enlaceVencido = useSearchParams().get('error') === 'enlace';

  if (resultado.estado === 'enviado') {
    return (
      <div className={ui.tarjeta} role="status">
        <p className={ui.titulo}>Revisá tu correo</p>
        <p>
          Te mandamos un enlace a <b>{resultado.correo}</b>. Abrilo en este mismo teléfono o compu para entrar.
        </p>
        <p className={ui.nota}>Si no llega en un par de minutos, buscá en spam o promociones.</p>
      </div>
    );
  }

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      <div>
        <p className={ui.titulo}>Entrá a DORA</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Te mandamos un enlace a tu correo. Sin contraseñas.</p>
      </div>
      {enlaceVencido && <p className={ui.error}>Ese enlace ya venció o se usó. Pedí uno nuevo.</p>}
      <div className={ui.campo}>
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
      </div>
      {resultado.estado === 'error' && <p className={ui.error} role="alert">{resultado.mensaje}</p>}
      <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="submit" disabled={enviando}>
        {enviando ? 'Mandando…' : 'Mandarme el enlace'}
      </button>
    </form>
  );
}
