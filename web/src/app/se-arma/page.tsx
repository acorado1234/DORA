/**
 * SE ARMA (/se-arma): la página del enlace en la bio de TikTok e Instagram. Pública: se abre sin cuenta.
 * Muestra las ganas que se están armando ahora; tocar una lleva a su página, con "Yo también".
 * Si no hay ninguna, muestra ideas de DORA para armar las primeras.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PorArmarse } from '@/componentes/eventos/PorArmarse';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { ganasPorArmarse } from '@/datos/publico';
import { ideasParaPersona } from '@/dominio/ideas';
import navegacion from '@/componentes/navegacion/navegacion.module.css';
import ui from '@/componentes/ui/ui.module.css';

const TITULO = '¿Se arma o no se arma?';
const DESCRIPCION = 'Las ganas que se están armando ahora en Guatemala. Elegí una y sumate.';

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  openGraph: { title: TITULO, description: DESCRIPCION, siteName: 'DORA', locale: 'es_GT', type: 'website' },
};

async function Lista() {
  const ganas = await ganasPorArmarse();
  return <PorArmarse ganas={ganas} ideas={ganas?.length === 0 ? ideasParaPersona([]) : []} />;
}

export default function SeArma() {
  return (
    <>
      <header className={navegacion.encabezado}>
        <div>
          <Link href="/" aria-label="Ir a DORA" style={{ display: 'inline-block' }}><Marca tamano="chica" /></Link>
        </div>
      </header>
      <main className={navegacion.contenido}>
        <h1 className={ui.tituloGrande}>{TITULO}</h1>
        <p className={ui.nota}>Si se junta la gente que hace falta, se hace.</p>
        <Suspense fallback={<><Esqueleto alto={150} /><Esqueleto alto={150} /></>}>
          <Lista />
        </Suspense>
        <p className={ui.nota} style={{ textAlign: 'center' }}>
          Solo para mayores de 18. <Link href="/familias">Cómo cuida DORA</Link>
        </p>
        <p className={ui.nota} style={{ textAlign: 'center' }}>
          <Link href="/cielo">El cielo de Guatemala</Link>
        </p>
        <PieLegal />
      </main>
    </>
  );
}
