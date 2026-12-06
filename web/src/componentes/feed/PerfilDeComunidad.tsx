/**
 * PERFIL DE UNA COMUNIDAD (piezas, como Instagram): el fondo de vidrio que sale de su foto más nueva
 * (sin fotos, su color), la cabecera con sus números (seguidores, miembros, encuentros) y la grilla
 * de lo que publicó, con los me gusta de cada una.
 */
import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import type { NumerosDeComunidad, PublicacionDePerfil } from '@/datos/feed';
import { inicialesComunidad } from '@/dominio/comunidades';
import { cifraCorta } from '@/dominio/feed';
import { Corazon, VariasFotos } from './Iconos';
import estilos from './feed.module.css';

/** El vidrio de fondo de todas las pantallas de la comunidad: su foto más nueva, muy difuminada. */
export function FondoDeComunidad({ color, foto }: { color: string; foto: string | null }) {
  return (
    <div className={estilos.fondo} style={{ '--c': color } as CSSProperties} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {foto && <img src={foto} alt="" />}
    </div>
  );
}

export function CabeceraDeComunidad({ nombre, color, numeros, marcas, children }: {
  nombre: string; color: string; numeros: NumerosDeComunidad; marcas?: ReactNode; children?: ReactNode;
}) {
  const cifras = [
    { valor: numeros.seguidores, nombre: numeros.seguidores === 1 ? 'Seguidor' : 'Seguidores' },
    { valor: numeros.miembros, nombre: numeros.miembros === 1 ? 'Miembro' : 'Miembros' },
    { valor: numeros.encuentros, nombre: numeros.encuentros === 1 ? 'Encuentro' : 'Encuentros' },
  ];
  return (
    <section className={estilos.cabecera} style={{ '--c': color } as CSSProperties}>
      <div className={estilos.cabeceraFila}>
        <div className={estilos.anillo}><span aria-hidden="true">{inicialesComunidad(nombre)}</span></div>
        <ul className={estilos.cifras} aria-label="Números de la comunidad">
          {cifras.map((c) => (
            <li key={c.nombre}><b>{cifraCorta(c.valor)}</b><span>{c.nombre}</span></li>
          ))}
        </ul>
      </div>
      <h1 className={estilos.nombreComunidad}>{nombre}</h1>
      {marcas}
      {children}
    </section>
  );
}

/** Las secciones de la comunidad, como pestañas: llevan a cada parte de la misma página. */
export function SeccionesDeComunidad({ ganas }: { ganas: number }) {
  return (
    <nav className={estilos.secciones} aria-label="Secciones de la comunidad">
      <a href="#publicaciones">Publicaciones</a>
      <a href="#ganas">{ganas > 0 ? `Ganas · ${ganas}` : 'Ganas'}</a>
      <a href="#miembros">Miembros</a>
    </nav>
  );
}

export function GrillaDePublicaciones({ slug, publicaciones }: { slug: string; publicaciones: PublicacionDePerfil[] }) {
  return (
    <ul className={estilos.grilla} aria-label="Publicaciones">
      {publicaciones.map((p, i) => (
        <li key={p.id}>
          <Link className={estilos.celda} href={`/comunidades/${slug}/publicaciones/${p.id}`} aria-label={`Publicación ${i + 1}, ${p.meGusta} me gusta`}>
            {p.fotos[0]
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={p.fotos[0]} alt="" loading={i < 6 ? 'eager' : 'lazy'} />
              : <span className={estilos.celdaTexto}>{p.texto}</span>}
            {p.fotos.length > 1 && <span className={estilos.celdaVarias}><VariasFotos /></span>}
            <span className={estilos.celdaMeGusta} aria-hidden="true"><Corazon tamano={13} />{cifraCorta(p.meGusta)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
