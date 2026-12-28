/**
 * EL LUGAR RESPONDE (/lugar/[codigo], s25-2): la página del enlace que quien organiza le manda al café o parque.
 * Pública, sin cuenta. La consulta (y la sesión, si hay) va en su Suspense. Nada de buscadores ni de vistas previas.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PantallaDelLugar } from '@/componentes/lugar/PantallaDelLugar';
import { Marca } from '@/componentes/marca/Marca';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { organizoEsteAviso, verAvisoLugar } from '@/datos/lugar-responde';
import { obtenerUsuario } from '@/datos/sesion';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = {
  title: 'Un grupo de DORA',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

async function Estado({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const [aviso, usuario] = await Promise.all([verAvisoLugar(codigo), obtenerUsuario()]);
  const organizo = aviso && usuario ? await organizoEsteAviso(usuario.id, aviso) : false;
  return <PantallaDelLugar codigo={codigo} aviso={aviso} organizo={organizo} />;
}

export default function Lugar({ params }: { params: Promise<{ codigo: string }> }) {
  return (
    <main className={ui.pantalla}>
      <article className={ui.columna}>
        <Link href="/" aria-label="Ir a DORA" style={{ alignSelf: 'center' }}>
          <Marca tamano="chica" />
        </Link>
        <Suspense fallback={<><Esqueleto alto={110} /><Esqueleto alto={110} /></>}>
          <Estado params={params} />
        </Suspense>
      </article>
    </main>
  );
}
