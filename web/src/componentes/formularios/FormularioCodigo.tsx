'use client';
/**
 * FORMULARIO CÓDIGO: después de mandar el correo, aquí se escriben los 6 dígitos que llegaron.
 * Sirve aunque el correo se abra en otro navegador o en otro teléfono: la sesión queda en este.
 */
import { useActionState } from 'react';
import { verificarCodigo, type EstadoCodigo } from '@/app/entrar/acciones';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoCodigo = {};

export function FormularioCodigo({ correo }: { correo: string }) {
  const [{ mensaje }, accion, verificando] = useActionState(verificarCodigo, INICIAL);

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      <div>
        <p className={ui.titulo}>Revisá tu correo</p>
        <p style={{ marginTop: 4 }}>Te mandamos un código de 6 números a <b>{correo}</b>. Escribilo aquí.</p>
      </div>
      <input type="hidden" name="correo" value={correo} />
      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="codigo">Código</label>
        <input
          className={`${ui.entrada} ${ui.codigo}`}
          id="codigo"
          name="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={11}
          placeholder="123456"
          aria-invalid={!!mensaje}
          autoFocus
          required
        />
        {mensaje && <p className={ui.error} role="alert">{mensaje}</p>}
      </div>
      <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="submit" disabled={verificando}>
        {verificando ? 'Entrando…' : 'Entrar'}
      </button>
      <p className={ui.nota}>
        También podés tocar el botón del correo. Si no llega en un par de minutos, buscá en spam o promociones.{' '}
        <a href="/entrar">Usar otro correo</a>
      </p>
    </form>
  );
}
