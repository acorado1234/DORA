'use client';
/**
 * PASAR LA BATUTA: a quien ya llegó varias veces a una comunidad y nunca organizó ahí, después del encuentro,
 * una línea para armar el próximo. "Armar el próximo" abre "Tengo ganas de…" ya lleno (no crea nada solo);
 * "Ahora no" la esconde 30 días en esa comunidad. Sin insignias ni títulos.
 * Sale en la página del encuentro y en "Para armar" de Mi semana (ahí con el nombre de la comunidad).
 */
import Link from 'next/link';
import { useActionState } from 'react';
import { ahoraNoOrganizarAccion, type EstadoAhoraNo } from '@/app/(con-sesion)/eventos/acciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoAhoraNo = {};

export function ArmarElProximo({ eventoId, comunidadId, slug, comunidad }: { eventoId: string; comunidadId: string; slug: string; comunidad?: string }) {
  const [{ error }, accion, enviando] = useActionState(ahoraNoOrganizarAccion, INICIAL);
  return (
    <form action={accion} className={estilos.repetimos} aria-label={comunidad ? `Armar el próximo en ${comunidad}` : 'Armar el próximo'}>
      <input type="hidden" name="comunidadId" value={comunidadId} />
      {comunidad && <p className={ui.nota}>En <b>{comunidad}</b></p>}
      <p className={ui.nota}><b>¿Armás el próximo?</b> Ya sabés cómo es; te lo dejamos casi listo.</p>
      <div className={ui.dos}>
        <Link className={`${ui.boton} ${ui.primario}`} href={`/comunidades/${slug}/eventos/nuevo?armar=${eventoId}`}>Armar el próximo</Link>
        <button type="submit" disabled={enviando} className={`${ui.boton} ${ui.suave}`}>Ahora no</button>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
