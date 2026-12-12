/**
 * TARJETA DE GANAS EN "PARA VOS" (s50-1): unas ganas abiertas a pantalla completa, con el mismo alto y gesto
 * que una publicación. En grande qué, cuándo y en qué zona; "Faltan N" (o "Se armó") y "Yo también".
 * Sin cuenta no hay caras ni nombres, solo los números; "Yo también" pide entrar y vuelve a estas ganas.
 * Con cuenta, el collage de quienes van (s50-3): sus fotos o iniciales, hasta 5 y "+N", solo si la base deja verlas.
 */
import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { GanasDeParaVos } from '@/datos/feed';
import { COLOR_COMUNIDAD_POR_DEFECTO } from '@/dominio/catalogos';
import { collageDeCaras, numerosDeGanas } from '@/dominio/para-vos';
import { FotoOIniciales } from '@/componentes/perfil/FotoOIniciales';
import com from '@/componentes/comunidades/comunidades.module.css';
import { BotonVoy } from '@/componentes/eventos/BotonesEvento';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './feed.module.css';

export function TarjetaGanas({ g, conSesion }: { g: GanasDeParaVos; conSesion: boolean }) {
  const donde = g.virtual ? 'En línea' : g.zona;
  const collage = conSesion ? collageDeCaras(g.caras, g.van) : { caras: [], mas: 0 };
  return (
    <article id={`ganas-${g.id}`} className={estilos.tarjeta} style={{ '--c': COLOR_COMUNIDAD_POR_DEFECTO } as CSSProperties} aria-label={`Ganas: ${g.titulo}`}>
      <div className={`${estilos.pie} ${estilos.pieGanas}`}>
        <span className={estilos.etiquetaGanas}>Unas ganas{g.comunidad ? ` · ${g.comunidad}` : ''}</span>
        <h2 className={estilos.tituloGanas}>{g.titulo}</h2>
        <p className={estilos.texto}>{g.cuando}{donde ? ` · ${donde}` : ''}</p>
        {collage.caras.length > 0 && (
          <ul className={com.collage} aria-label="Quiénes van">
            {collage.caras.map((c) => <li key={c.perfilId}><FotoOIniciales nombre={c.nombre} foto={c.foto} /></li>)}
            {collage.mas > 0 && <li className={com.collageMas}>+{collage.mas}</li>}
          </ul>
        )}
        <p className={estilos.numerosGanas}>{numerosDeGanas(g)}</p>
        {conSesion
          ? <BotonVoy eventoId={g.id} contador={{ minimo: g.minimo, van: g.van }} />
          : <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/eventos/${g.id}`}>Yo también</Link>}
      </div>
    </article>
  );
}
