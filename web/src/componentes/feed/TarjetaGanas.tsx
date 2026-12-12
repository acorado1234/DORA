/**
 * TARJETA DE GANAS EN "PARA VOS" (s50-1): unas ganas abiertas a pantalla completa, con el mismo alto y gesto
 * que una publicación. En grande qué, cuándo y en qué zona; "Faltan N" (o "Se armó") y "Yo también".
 * Sin cuenta no hay caras ni nombres, solo los números; "Yo también" pide entrar y vuelve a estas ganas.
 */
import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { GanasDeParaVos } from '@/datos/feed';
import { COLOR_COMUNIDAD_POR_DEFECTO } from '@/dominio/catalogos';
import { numerosDeGanas } from '@/dominio/para-vos';
import { BotonVoy } from '@/componentes/eventos/BotonesEvento';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './feed.module.css';

export function TarjetaGanas({ g, conSesion }: { g: GanasDeParaVos; conSesion: boolean }) {
  const donde = g.virtual ? 'En línea' : g.zona;
  return (
    <article id={`ganas-${g.id}`} className={estilos.tarjeta} style={{ '--c': COLOR_COMUNIDAD_POR_DEFECTO } as CSSProperties} aria-label={`Ganas: ${g.titulo}`}>
      <div className={`${estilos.pie} ${estilos.pieGanas}`}>
        <span className={estilos.etiquetaGanas}>Unas ganas{g.comunidad ? ` · ${g.comunidad}` : ''}</span>
        <h2 className={estilos.tituloGanas}>{g.titulo}</h2>
        <p className={estilos.texto}>{g.cuando}{donde ? ` · ${donde}` : ''}</p>
        <p className={estilos.numerosGanas}>{numerosDeGanas(g)}</p>
        {conSesion
          ? <BotonVoy eventoId={g.id} contador={{ minimo: g.minimo, van: g.van }} />
          : <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/eventos/${g.id}`}>Yo también</Link>}
      </div>
    </article>
  );
}
