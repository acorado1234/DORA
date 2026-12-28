'use client';
/**
 * ¿SEGUIMOS? (botones, s71-2): "Armar" lleva a "Tengo ganas de…" ya llenado; "Ahora no" lo guarda en la base
 * (solo quien organiza) y esconde la tarjeta una semana.
 */
import Link from 'next/link';
import { useActionState } from 'react';
import { ahoraNoSeguimosAccion, type EstadoAhoraNoSeguimos } from '@/app/(con-sesion)/comunidades/acciones';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoAhoraNoSeguimos = {};

export function AhoraNoSeguimos({ comunidadId, armar }: { comunidadId: string; armar: string }) {
  const [{ error }, accion, enviando] = useActionState(ahoraNoSeguimosAccion, INICIAL);
  return (
    <form action={accion}>
      <input type="hidden" name="comunidadId" value={comunidadId} />
      <div className={ui.dos}>
        <Link className={`${ui.boton} ${ui.primario}`} href={armar}>Armar</Link>
        <button type="submit" disabled={enviando} className={`${ui.boton} ${ui.suave}`}>Ahora no</button>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
