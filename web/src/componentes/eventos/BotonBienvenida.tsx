'use client';
/**
 * DAR LA BIENVENIDA (quien organiza): a alguien que ya llegó. Si todavía no es parte de la
 * comunidad, queda como miembro (también en las "Al primer encuentro") y le llega un aviso.
 */
import { useActionState } from 'react';
import { darBienvenidaAccion, type EstadoBienvenida } from '@/app/(con-sesion)/eventos/acciones';
import estilos from './eventos.module.css';

const INICIAL: EstadoBienvenida = {};

export function BotonBienvenida({ eventoId, perfilId, nombre }: { eventoId: string; perfilId: string; nombre: string }) {
  const [{ error }, accion, enviando] = useActionState(darBienvenidaAccion, INICIAL);
  return (
    <form action={accion}>
      <input type="hidden" name="eventoId" value={eventoId} />
      <input type="hidden" name="perfilId" value={perfilId} />
      <button type="submit" className={estilos.bienvenida} disabled={enviando} aria-label={`Dar la bienvenida a ${nombre}`}>
        {enviando ? '…' : 'Dar la bienvenida'}
      </button>
      {error && <span role="alert" className={estilos.bienvenidaError}>{error}</span>}
    </form>
  );
}
