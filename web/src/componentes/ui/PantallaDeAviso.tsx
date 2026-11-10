/**
 * PANTALLA DE AVISO: lo que se ve cuando una página no existe o algo falló.
 * Nunca un "Error 404" pelado ni una pantalla en inglés: la marca, un título cálido,
 * una línea que dice qué hacer y los botones para seguir (van como children).
 * La usan app/not-found.tsx y app/error.tsx.
 */
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Marca } from '@/componentes/marca/Marca';
import ui from './ui.module.css';

export function PantallaDeAviso({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <main className={ui.pantalla}>
      <div className={ui.columna}>
        <Link href="/" aria-label="Volver al inicio" style={{ alignSelf: 'center' }}>
          <Marca tamano="chica" />
        </Link>
        <div className={ui.vacio} role="status">
          <h1 className={ui.titulo}>{titulo}</h1>
          <p className={ui.nota}>{texto}</p>
          {children}
        </div>
      </div>
    </main>
  );
}
