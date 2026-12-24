/**
 * SEGUÍ MI ENCUENTRO (/sigo/[codigo]): la página del enlace que alguien le manda a su contacto de confianza.
 * Pública, sin cuenta y sin guardar nada. La consulta va en su Suspense. Nada de buscadores ni de vistas previas.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Marca } from '@/componentes/marca/Marca';
import { PantallaDeSeguimiento } from '@/componentes/seguimiento/PantallaDeSeguimiento';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { leerSeguimiento } from '@/datos/seguimientos';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = {
  title: 'Seguí mi encuentro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

async function Estado({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  return <PantallaDeSeguimiento seguimiento={await leerSeguimiento(codigo)} />;
}

export default function Sigo({ params }: { params: Promise<{ codigo: string }> }) {
  return (
    <main className={ui.pantalla}>
      <article className={ui.columna}>
        <Link href="/" aria-label="Ir a DORA" style={{ alignSelf: 'center' }}>
          <Marca tamano="chica" />
        </Link>
        <Suspense fallback={<><Esqueleto alto={90} /><Esqueleto alto={110} /></>}>
          <Estado params={params} />
        </Suspense>
      </article>
    </main>
  );
}
