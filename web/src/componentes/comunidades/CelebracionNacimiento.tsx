'use client';
/**
 * CELEBRACIÓN: la primera vez que un miembro entra a su comunidad ya nacida,
 * los 5 puntos se juntan y se encienden en una estrella. Se ve hasta que la cierra, una vez
 * por comunidad en cada teléfono (se recuerda en este navegador; si se borra, se vuelve a ver).
 */
import { useEffect, useRef, type CSSProperties } from 'react';
import { NACE } from '@/dominio/catalogos';
import { useVistaUnaVez } from '@/componentes/ui/vistaUnaVez';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './nacimiento.module.css';

export function CelebracionNacimiento({ comunidadId, nombre, color, miembros }: {
  comunidadId: string; nombre: string; color: string; miembros: number;
}) {
  const { mostrar: abierta, marcarVista: cerrar } = useVistaUnaVez(`dora-nacio-visto-${comunidadId}`);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierta) return;
    boton.current?.focus();
    const cerrarConEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', cerrarConEsc);
    return () => window.removeEventListener('keydown', cerrarConEsc);
  }, [abierta, cerrar]);

  if (!abierta) return null;

  return (
    <div className={estilos.velo} role="dialog" aria-modal="true" aria-labelledby="nacio-titulo" style={{ '--c': color } as CSSProperties}>
      <div className={estilos.escena}>
        <div className={estilos.cielo} aria-hidden="true">
          <span className={estilos.halo} />
          {Array.from({ length: NACE }, (_, i) => (
            <i key={i} className={estilos.punto} style={{ '--a': `${(360 / NACE) * i}deg` } as CSSProperties} />
          ))}
          <span className={estilos.estrella} />
        </div>
        <p id="nacio-titulo" className={estilos.nacioTitulo}>{nombre} nació</p>
        <p className={estilos.nacioTexto}>Ya son {miembros}. Se abrieron el muro y las ganas.</p>
        <button ref={boton} type="button" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} onClick={cerrar}>
          Entrar
        </button>
      </div>
    </div>
  );
}
