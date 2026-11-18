'use client';
/**
 * PASAR LA BATUTA: a quien ya llegó varias veces a una comunidad y nunca organizó ahí, después del encuentro,
 * una línea para armar el próximo. "Armar el próximo" abre "Tengo ganas de…" ya lleno (no crea nada solo);
 * "Ahora no" la esconde 30 días en esa comunidad. Sin insignias ni títulos.
 */
import Link from 'next/link';
import { useActionState } from 'react';
import { ahoraNoOrganizarAccion, type EstadoAhoraNo } from '@/app/(con-sesion)/eventos/acciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoAhoraNo = {};

export function ArmarElProximo({ eventoId, comunidadId, slug }: { eventoId: string; comunidadId: string; slug: string }) {
  const [{ error }, accion, enviando] = useActionState(ahoraNoOrganizarAccion, INICIAL);
  return (
    <form action={accion} className={estilos.repetimos} aria-label="Armar el próximo">
      <input type="hidden" name="comunidadId" value={comunidadId} />
      <p className={ui.nota}><b>Ya conocés esto. ¿Querés armar el próximo vos?</b> DORA te acompaña.</p>
      <div className={ui.dos}>
        <Link className={`${ui.boton} ${ui.primario}`} href={`/comunidades/${slug}/eventos/nuevo?armar=${eventoId}`}>Armar el próximo</Link>
        <button type="submit" disabled={enviando} className={`${ui.boton} ${ui.suave}`}>Ahora no</button>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
