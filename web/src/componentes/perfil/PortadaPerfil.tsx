/**
 * PORTADA DEL PERFIL: foto (o iniciales), nombre y los intereses como luces.
 * Se arma sola: con menos de 3 intereses quedan huecos que invitan a elegir más.
 */
import type { CSSProperties } from 'react';
import { iniciales, INTERESES_PARA_PORTADA, interesesDePortada } from '@/dominio/perfiles';
import estilos from './perfil.module.css';

/** Puntos de luz fijos (no al azar: servidor y navegador dibujan lo mismo). Uno más por cada interés. */
const LUCES = [
  { left: '12%', top: '22%' }, { left: '84%', top: '18%' }, { left: '22%', top: '70%' },
  { left: '76%', top: '64%' }, { left: '50%', top: '10%' }, { left: '91%', top: '82%' },
];

export function PortadaPerfil({ nombre, foto, intereses }: { nombre: string; foto: string | null; intereses: readonly string[] }) {
  const areas = interesesDePortada(intereses);
  const huecos = Math.max(0, INTERESES_PARA_PORTADA - areas.length);
  return (
    <section className={estilos.portada} aria-label="Tu portada" data-portada={areas.length >= INTERESES_PARA_PORTADA ? 'armada' : 'a-medias'}>
      <div className={estilos.luces} aria-hidden="true">
        {LUCES.slice(0, areas.length + 1).map((p, i) => <i key={i} className={estilos.luz} style={p as CSSProperties} />)}
      </div>
      <div className={estilos.avatar}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {foto ? <img src={foto} alt="" referrerPolicy="no-referrer" /> : <span aria-hidden="true">{iniciales(nombre)}</span>}
      </div>
      <h1 className={estilos.nombre}>{nombre}</h1>
      <ul className={estilos.intereses} aria-label="Lo que te mueve">
        {areas.map((a) => <li key={a.id} className={estilos.interes}>{a.nombre}</li>)}
        {Array.from({ length: huecos }, (_, i) => <li key={`hueco-${i}`} className={`${estilos.interes} ${estilos.hueco}`} aria-hidden="true">+</li>)}
      </ul>
    </section>
  );
}
