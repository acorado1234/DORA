/**
 * RECIÉN LLEGUÉ (/recien-llegue): el enlace para quien llega solo a la U o a la capital. Pública: se abre sin cuenta.
 * Muestra 2 o 3 ganas presenciales reales que se están armando (las de ?zona= primero). Solo adultos: sumarse pide cuenta.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { RecienLlegue } from '@/componentes/eventos/RecienLlegue';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { ganasPorArmarse } from '@/datos/publico';
import { ganasParaRecienLlegado } from '@/dominio/recien-llegue';
import { leerZona } from '@/dominio/zonas';
import navegacion from '@/componentes/navegacion/navegacion.module.css';
import ui from '@/componentes/ui/ui.module.css';

const TITULO = 'Recién llegué. ¿Un café de una hora?';
const DESCRIPCION = 'Para quien llega a la U o a la capital: ganas reales cerca, con gente que también quiere conocer a alguien.';

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  openGraph: { title: TITULO, description: DESCRIPCION, siteName: 'DORA', locale: 'es_GT', type: 'website' },
};

type Busqueda = Promise<{ zona?: string | string[] }>;

async function Lista({ busqueda }: { busqueda: Busqueda }) {
  const { zona } = await busqueda;
  const ganas = await ganasPorArmarse();
  return <RecienLlegue ganas={ganas && ganasParaRecienLlegado(ganas, leerZona(zona))} />;
}

export default function PaginaRecienLlegue({ searchParams }: { searchParams: Busqueda }) {
  return (
    <>
      <header className={navegacion.encabezado}>
        <div>
          <Link href="/" aria-label="Ir a DORA" style={{ display: 'inline-block' }}><Marca tamano="chica" /></Link>
        </div>
      </header>
      <main className={navegacion.contenido}>
        <h1 className={ui.tituloGrande}>{TITULO}</h1>
        <p className={ui.nota}>Siempre en un lugar público y nunca a solas: se hace cuando se junta la gente que hace falta.</p>
        <Suspense fallback={<><Esqueleto alto={150} /><Esqueleto alto={150} /></>}>
          <Lista busqueda={searchParams} />
        </Suspense>
        <p className={ui.nota} style={{ textAlign: 'center' }}>
          Solo para mayores de 18. <Link href="/familias">Cómo cuida DORA</Link>
        </p>
        <PieLegal />
      </main>
    </>
  );
}
