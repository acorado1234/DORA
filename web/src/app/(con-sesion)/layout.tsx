/**
 * MARCO CON SESIÓN: todas las páginas de adentro comparten la marca y la campana arriba y la barra abajo.
 * Es estático (no lee la sesión): la campana y cada página la piden dentro de su <Suspense>.
 */
import Link from 'next/link';
import { Suspense } from 'react';
import { Marca } from '@/componentes/marca/Marca';
import { BarraInferior, BarraInferiorBase } from '@/componentes/navegacion/BarraInferior';
import { Campana, CampanaBase } from '@/componentes/navegacion/Campana';
import estilos from '@/componentes/navegacion/navegacion.module.css';

export default function MarcoConSesion({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <header className={estilos.encabezado}>
        <div>
          <Link href="/inicio" aria-label="DORA, ir a Para vos" style={{ display: 'inline-block' }}>
            <Marca tamano="chica" />
          </Link>
          <Suspense fallback={<CampanaBase numero={null} />}>
            <Campana />
          </Suspense>
        </div>
      </header>
      <main className={estilos.contenido}>{children}</main>
      <Suspense fallback={<BarraInferiorBase ruta={null} />}>
        <BarraInferior />
      </Suspense>
    </>
  );
}
