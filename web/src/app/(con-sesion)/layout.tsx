/**
 * MARCO CON SESIÓN: todas las páginas de adentro comparten la marca arriba y la barra abajo.
 * Es estático (no lee la sesión): cada página la pide dentro de su <Suspense>.
 */
import Link from 'next/link';
import { Suspense } from 'react';
import { Marca } from '@/componentes/marca/Marca';
import { BarraInferior, BarraInferiorBase } from '@/componentes/navegacion/BarraInferior';
import estilos from '@/componentes/navegacion/navegacion.module.css';

export default function MarcoConSesion({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <header className={estilos.encabezado}>
        <div>
          <Link href="/inicio" aria-label="DORA, ir a Para vos" style={{ display: 'inline-block' }}>
            <Marca tamano="chica" />
          </Link>
        </div>
      </header>
      <main className={estilos.contenido}>{children}</main>
      <Suspense fallback={<BarraInferiorBase ruta={null} />}>
        <BarraInferior />
      </Suspense>
    </>
  );
}
