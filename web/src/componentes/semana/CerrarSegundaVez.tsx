'use client';
/** TU SEGUNDA VEZ (la X, s78-2): "Ahora no" guarda en tarjetas_cerradas que no vuelva y la tarjeta se va. */
import { useActionState } from 'react';
import { cerrarSegundaVezAccion, type EstadoCerrarTarjeta } from '@/app/(con-sesion)/semana/acciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './semana.module.css';

const INICIAL: EstadoCerrarTarjeta = {};

export function CerrarSegundaVez({ clave }: { clave: string }) {
  const [{ error }, accion, enviando] = useActionState(cerrarSegundaVezAccion, INICIAL);
  return (
    <form action={accion} className={estilos.cerrar}>
      <input type="hidden" name="eventoId" value={clave} />
      <button type="submit" disabled={enviando} className={estilos.x} aria-label="Ahora no" title="Ahora no">×</button>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
