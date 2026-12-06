/**
 * TARJETA DE "PARA VOS": una publicación a pantalla completa, como TikTok. Fotos de fondo, la comunidad
 * abajo con Seguir y el texto; a la derecha, me gusta y compartir. Nunca dice quién la escribió: habla la comunidad.
 */
import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { PublicacionDeFeed } from '@/datos/feed';
import { inicialesComunidad } from '@/dominio/comunidades';
import { enlaceWhatsApp } from '@/dominio/enlaces';
import { BotonMeGusta, BotonSeguir } from './BotonesFeed';
import { Fotos } from './Fotos';
import { Compartir } from './Iconos';
import { colorDe } from '@/componentes/comunidades/PiezasComunidad';
import estilos from './feed.module.css';

export function TarjetaParaVos({ p, direccion }: { p: PublicacionDeFeed; direccion: string }) {
  const enlace = `${direccion}/comunidades/${p.comunidad.slug}`;
  return (
    <article className={estilos.tarjeta} style={{ '--c': colorDe(p.comunidad) } as CSSProperties} aria-label={`Publicación de ${p.comunidad.nombre}`}>
      <Fotos fotos={p.fotos} de={p.comunidad.nombre} />
      <div className={estilos.pie}>
        <div className={estilos.quienFila}>
          <Link href={`/comunidades/${p.comunidad.slug}`} className={estilos.quien}>
            <span className={estilos.avatarChico} aria-hidden="true">{inicialesComunidad(p.comunidad.nombre)}</span>
            <b>{p.comunidad.nombre}</b>
          </Link>
          <BotonSeguir comunidadId={p.comunidad.id} laSigo={p.laSigo} nombre={p.comunidad.nombre} />
        </div>
        {p.texto && <p className={estilos.texto}>{p.texto}</p>}
      </div>
      <div className={estilos.acciones}>
        <BotonMeGusta publicacionId={p.id} marcado={p.mioMeGusta} total={p.meGusta} />
        <a className={estilos.accion} href={enlaceWhatsApp(`Mirá ${p.comunidad.nombre} en DORA: ${enlace}`)} target="_blank" rel="noopener noreferrer">
          <span><Compartir tamano={24} /></span>
          <span>Compartir</span>
        </a>
      </div>
    </article>
  );
}
