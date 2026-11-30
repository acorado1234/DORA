/**
 * PIEZAS DE COMUNIDAD: avatar, píldora de área, progreso hacia los 5 y tarjeta para listas.
 * Son componentes de servidor (solo dibujan); no leen datos por su cuenta.
 */
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Comunidad } from '@/datos/comunidades';
import { buscarArea, COLOR_COMUNIDAD_POR_DEFECTO, NACE } from '@/dominio/catalogos';
import { faltanParaNacer, inicialesComunidad } from '@/dominio/comunidades';
import { enlaceDeRed, textoDeRed, type RedesDeComunidad } from '@/dominio/redes';
import estilos from './comunidades.module.css';

export function colorDe(c: Pick<Comunidad, 'color'>): string {
  return c.color ?? COLOR_COMUNIDAD_POR_DEFECTO;
}

export function AvatarComunidad({ comunidad, grande = false }: { comunidad: Pick<Comunidad, 'nombre' | 'color'>; grande?: boolean }) {
  return (
    <span className={`${estilos.avatar} ${grande ? estilos.avatarGrande : ''}`} style={{ '--c': colorDe(comunidad) } as CSSProperties} aria-hidden="true">
      {inicialesComunidad(comunidad.nombre)}
    </span>
  );
}

export function PildoraArea({ area }: { area: string | null }) {
  const a = buscarArea(area);
  if (!a) return null;
  return <span className={estilos.pildora} style={{ '--p': a.color } as CSSProperties}><i aria-hidden="true" />{a.nombre}</span>;
}

export function SelloOficial() {
  return <span className={estilos.sello}>✓ Oficial</span>;
}

/** La marca "Creador": la pone DORA, nunca quien crea la comunidad. */
export function MarcaCreador() {
  return <span className={estilos.sello}>Creador</span>;
}

/** Instagram, TikTok y web de la comunidad, como enlaces. Sin redes, nada. */
export function RedesDeLaComunidad({ redes }: { redes: RedesDeComunidad }) {
  const puestas = (['instagram', 'tiktok', 'web'] as const).flatMap((red) => (redes[red] ? [{ red, valor: redes[red] }] : []));
  if (puestas.length === 0) return null;
  return (
    <ul className={estilos.redes} aria-label="Redes de la comunidad">
      {puestas.map(({ red, valor }) => (
        <li key={red}>
          <a href={enlaceDeRed(red, valor)} target="_blank" rel="noopener noreferrer nofollow">{textoDeRed(red, valor)}</a>
        </li>
      ))}
    </ul>
  );
}

/** Cinco casillas que se iluminan con cada miembro, hasta que la comunidad nace. */
export function ProgresoNacer({ comunidad }: { comunidad: Pick<Comunidad, 'tipo' | 'miembros' | 'nacio'> }) {
  if (comunidad.tipo === 'institucion') return null;
  const faltan = faltanParaNacer(comunidad);
  return (
    <div className={estilos.progreso}>
      <div className={estilos.casillas} role="img" aria-label={`${Math.min(comunidad.miembros, NACE)} de ${NACE} para nacer`}>
        {Array.from({ length: NACE }, (_, i) => <i key={i} className={i < comunidad.miembros ? estilos.llena : undefined} />)}
      </div>
      <div className={estilos.textoProgreso}>
        <span>{comunidad.nacio ? '¡Ya nació!' : `Faltan ${faltan} para que nazca`}</span>
        <span>{comunidad.miembros} {comunidad.miembros === 1 ? 'miembro' : 'miembros'}</span>
      </div>
    </div>
  );
}

export function TarjetaComunidad({ comunidad }: { comunidad: Comunidad }) {
  return (
    <Link href={`/comunidades/${comunidad.slug}`} className={estilos.tarjeta} style={{ '--c': colorDe(comunidad) } as CSSProperties}>
      <span className={estilos.portadita}><AvatarComunidad comunidad={comunidad} /></span>
      <span className={estilos.cuerpo}>
        <span className={estilos.nombre}>{comunidad.nombre}</span>
        <span className={estilos.fila}>
          <PildoraArea area={comunidad.area} />
          {comunidad.verificada && <SelloOficial />}
        </span>
        <ProgresoNacer comunidad={comunidad} />
      </span>
    </Link>
  );
}
