'use client';
/**
 * BOTONES DEL FEED: me gusta y seguir. Cambian al instante (el número también) y la base guarda;
 * si no se pudo, vuelven atrás. Sin cuenta, la acción lleva a entrar y de ahí de vuelta a "Para vos".
 */
import { useState, useTransition } from 'react';
import { meGustaAccion, seguirAccion } from '@/app/feed/acciones';
import { cifraCorta } from '@/dominio/feed';
import { Corazon } from './Iconos';
import estilos from './feed.module.css';

export function BotonMeGusta({ publicacionId, marcado, total }: { publicacionId: string; marcado: boolean; total: number }) {
  const [estado, setEstado] = useState({ marcado, total });
  const [, empezar] = useTransition();
  function tocar() {
    const antes = estado;
    const darlo = !antes.marcado;
    setEstado({ marcado: darlo, total: Math.max(0, antes.total + (darlo ? 1 : -1)) });
    empezar(async () => {
      if ((await meGustaAccion(publicacionId, darlo)).error) setEstado(antes);
    });
  }
  return (
    <button type="button" className={estilos.accion} aria-pressed={estado.marcado} aria-label={`Me gusta, ${estado.total}`} onClick={tocar}>
      <span><Corazon tamano={26} /></span>
      <span aria-hidden="true">{cifraCorta(estado.total)}</span>
    </button>
  );
}

export function BotonSeguir({ comunidadId, laSigo, nombre, grande = false }: { comunidadId: string; laSigo: boolean; nombre: string; grande?: boolean }) {
  const [sigo, setSigo] = useState(laSigo);
  const [, empezar] = useTransition();
  function tocar() {
    const seguir = !sigo;
    setSigo(seguir);
    empezar(async () => {
      if ((await seguirAccion(comunidadId, seguir)).error) setSigo(!seguir);
    });
  }
  return (
    <button type="button" className={`${estilos.seguir} ${grande ? estilos.seguirGrande : ''}`} aria-pressed={sigo}
      aria-label={sigo ? `Dejar de seguir ${nombre}` : `Seguir ${nombre}`} onClick={tocar}>
      {sigo ? 'Siguiendo' : 'Seguir'}
    </button>
  );
}
