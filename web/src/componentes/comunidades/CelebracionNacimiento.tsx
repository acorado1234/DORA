'use client';
/**
 * CELEBRACIÓN: la primera vez que un miembro entra a su comunidad ya nacida,
 * los 5 puntos se juntan y se encienden en una estrella. Se ve hasta que la cierra, una vez
 * por comunidad en cada teléfono (se recuerda en este navegador; si se borra, se vuelve a ver).
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { NACE } from '@/dominio/catalogos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './nacimiento.module.css';

const clave = (comunidadId: string) => `dora-nacio-visto-${comunidadId}`;

function yaLaVio(comunidadId: string): boolean {
  try {
    return window.localStorage.getItem(clave(comunidadId)) === '1';
  } catch {
    return true; // sin almacenamiento, mejor no repetir la celebración en cada visita
  }
}

/** Avisa si otra pestaña marcó la celebración como vista. */
function escucharAlmacenamiento(avisar: () => void) {
  window.addEventListener('storage', avisar);
  return () => window.removeEventListener('storage', avisar);
}

function marcarVista(comunidadId: string) {
  try {
    window.localStorage.setItem(clave(comunidadId), '1');
  } catch {
    // sin almacenamiento: no pasa nada
  }
}

export function CelebracionNacimiento({ comunidadId, nombre, color, miembros }: {
  comunidadId: string; nombre: string; color: string; miembros: number;
}) {
  // En el servidor se asume "ya la vio": la celebración solo aparece en el navegador.
  const vista = useSyncExternalStore(escucharAlmacenamiento, () => yaLaVio(comunidadId), () => true);
  const [cerrada, setCerrada] = useState(false);
  const abierta = !vista && !cerrada;
  const boton = useRef<HTMLButtonElement>(null);

  const cerrar = useCallback(() => {
    marcarVista(comunidadId);
    setCerrada(true);
  }, [comunidadId]);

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
        <p className={estilos.nacioTexto}>Ya son {miembros}. Se abrieron el muro y los encuentros.</p>
        <button ref={boton} type="button" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} onClick={cerrar}>
          Entrar
        </button>
      </div>
    </div>
  );
}
