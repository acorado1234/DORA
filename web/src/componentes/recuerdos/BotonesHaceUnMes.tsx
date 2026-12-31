'use client';
/**
 * HACE UN MES (botones, s77-2): "Repetirlo" lleva a "Tengo ganas de…" ya llenado; la X guarda en la base
 * que no se vuelva a mostrar (tarjetas_cerradas) y la tarjeta se va.
 */
import Link from 'next/link';
import { useActionState } from 'react';
import { cerrarHaceUnMesAccion, type EstadoCerrarTarjeta } from '@/app/(con-sesion)/inicio/acciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './recuerdos.module.css';

const INICIAL: EstadoCerrarTarjeta = {};

export function BotonesHaceUnMes({ eventoId, repetir }: { eventoId: string; repetir: string }) {
  const [{ error }, accion, enviando] = useActionState(cerrarHaceUnMesAccion, INICIAL);
  return (
    <>
      <form action={accion} className={estilos.cerrar}>
        <input type="hidden" name="eventoId" value={eventoId} />
        <button type="submit" disabled={enviando} className={estilos.x} aria-label="No volver a mostrar" title="No volver a mostrar">×</button>
      </form>
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={repetir}>Repetirlo</Link>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </>
  );
}
