'use client';
/**
 * FORMULARIO BORRAR MI CUENTA (s45-2): la persona escribe BORRAR y recién ahí se activa el botón.
 * El botón usa el color de alerta; la acción vuelve a revisar la palabra en el servidor.
 */
import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { borrarMiCuentaAccion, type EstadoBorrarCuenta } from '@/app/(con-sesion)/perfil/acciones';
import { confirmoBorrar, PALABRA_PARA_BORRAR } from '@/dominio/cuenta';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './perfil.module.css';

function BotonBorrar({ listo }: { listo: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className={`${ui.boton} ${ui.peligroso} ${ui.bloque}`} type="submit" disabled={!listo || pending}>
      {pending ? 'Borrando…' : 'Borrar mi cuenta'}
    </button>
  );
}

export function FormularioBorrarCuenta() {
  const [estado, accion] = useActionState<EstadoBorrarCuenta, FormData>(borrarMiCuentaAccion, {});
  const [palabra, setPalabra] = useState('');
  return (
    <form action={accion} className={estilos.formularioBorrar}>
      <label className={ui.campo}>
        <span className={ui.etiqueta}>Para confirmar, escribí {PALABRA_PARA_BORRAR}</span>
        <input className={ui.entrada} name="palabra" value={palabra} onChange={(e) => setPalabra(e.target.value)}
          autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      </label>
      {estado.error && <p className={ui.error} role="alert">{estado.error}</p>}
      <BotonBorrar listo={confirmoBorrar(palabra)} />
    </form>
  );
}
