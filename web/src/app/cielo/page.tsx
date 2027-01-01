/**
 * EL CIELO DE GUATEMALA (/cielo, s18-2b): cuánta gente se movió esta semana, por departamento. Pública: se abre sin cuenta.
 * Lee cielo_de_guatemala() por datos/cielo.ts dentro de <Suspense>. Sin personas ni comunidades: solo departamentos y cifras.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CieloDeGuatemala } from '@/componentes/cielo/CieloDeGuatemala';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { cieloDeGuatemala } from '@/datos/cielo';
import navegacion from '@/componentes/navegacion/navegacion.module.css';
import ui from '@/componentes/ui/ui.module.css';

const TITULO = 'DORA · El cielo de Guatemala';
const DESCRIPCION = 'Cuánta gente se juntó esta semana en Guatemala, en persona, departamento por departamento.';

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: DESCRIPCION,
  openGraph: { title: TITULO, description: DESCRIPCION, siteName: 'DORA', locale: 'es_GT', type: 'website' },
};

async function Cielo() {
  const { total, departamentos } = await cieloDeGuatemala();
  return <CieloDeGuatemala total={total} departamentos={departamentos} />;
}

export default function PaginaCielo() {
  return (
    <>
      <header className={navegacion.encabezado}>
        <div>
          <Link href="/" aria-label="Ir a DORA" style={{ display: 'inline-block' }}><Marca tamano="chica" /></Link>
        </div>
      </header>
      <main className={navegacion.contenido}>
        <h1 className={ui.tituloGrande}>El cielo de Guatemala</h1>
        <p className={ui.nota}>Solo cuenta a quien llegó de verdad a un encuentro. Nunca se ve quién.</p>
        <Suspense fallback={<Esqueleto alto={420} />}>
          <Cielo />
        </Suspense>
        <PieLegal />
      </main>
    </>
  );
}
