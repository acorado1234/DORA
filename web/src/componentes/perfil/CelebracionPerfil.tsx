'use client';
/**
 * CELEBRACIÓN DEL PERFIL: al cumplir los 4 logros de arranque, las 4 luces se juntan en una estrella.
 * Se ve una sola vez por persona en cada teléfono (componentes/ui/vistaUnaVez.ts). Mismo lenguaje que el "nacer" de una comunidad.
 */
import { useEffect, useRef, type CSSProperties } from 'react';
import { useVistaUnaVez } from '@/componentes/ui/vistaUnaVez';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/comunidades/nacimiento.module.css';

const LOGROS = 4;

export function CelebracionPerfil({ perfilId }: { perfilId: string }) {
  const { mostrar, marcarVista } = useVistaUnaVez(`dora-perfil-listo-${perfilId}`);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (mostrar) boton.current?.focus();
  }, [mostrar]);

  if (!mostrar) return null;

  return (
    <div className={estilos.velo} role="dialog" aria-modal="true" aria-labelledby="perfil-listo" style={{ '--c': 'var(--acento)' } as CSSProperties}
      onKeyDown={(e) => { if (e.key === 'Escape') marcarVista(); }}>
      <div className={estilos.escena}>
        <div className={estilos.cielo} aria-hidden="true">
          <span className={estilos.halo} />
          {Array.from({ length: LOGROS }, (_, i) => (
            <i key={i} className={estilos.punto} style={{ '--a': `${(360 / LOGROS) * i}deg` } as CSSProperties} />
          ))}
          <span className={estilos.estrella} />
        </div>
        <p id="perfil-listo" className={estilos.nacioTitulo}>Perfil listo</p>
        <p className={estilos.nacioTexto}>Foto, intereses, comunidad y primer &quot;Yo también&quot;. Ahora, a moverse.</p>
        <button ref={boton} type="button" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} onClick={marcarVista}>
          Listo
        </button>
      </div>
    </div>
  );
}
