/**
 * PÁGINA ENTRAR: Google o correo + código de 6 dígitos. Es pública.
 * Con ?para=ganas, ?para=comunidad o ?para=nuevas, avisa que después de entrar vuelve a lo que abrió.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { FormularioEntrar } from '@/componentes/formularios/FormularioEntrar';
import ui from '@/componentes/ui/ui.module.css';
import { Esqueleto } from '@/componentes/ui/Esqueleto';

export const metadata: Metadata = { title: 'Entrar' };

type Busqueda = Promise<{ para?: string | string[] }>;

const AVISOS: Record<string, string> = {
  ganas: 'Al entrar, se vuelve directo a esas ganas.',
  comunidad: 'Al entrar, se vuelve directo a la comunidad de la invitación.',
  nuevas: 'Al entrar, seguís directo a armar tus ganas.',
  feed: 'Al entrar, se vuelve directo a lo que estabas viendo.',
};

/** Si viene de unas ganas o de una comunidad abiertas sin cuenta, se le dice que vuelve directo ahí. */
async function AvisoAlVolver({ busqueda }: { busqueda: Busqueda }) {
  const { para } = await busqueda;
  const aviso = typeof para === 'string' ? AVISOS[para] : undefined;
  if (!aviso) return null;
  return <p className={ui.exito} role="status">{aviso}</p>;
}

export default function PaginaEntrar({ searchParams }: { searchParams: Busqueda }) {
  return (
    <main className={ui.pantalla}>
      <div className={ui.columna}>
        <Link href="/" aria-label="Volver al inicio" style={{ alignSelf: 'center' }}>
          <Marca tamano="chica" />
        </Link>
        <Suspense fallback={null}>
          <AvisoAlVolver busqueda={searchParams} />
        </Suspense>
        <Suspense fallback={<Esqueleto alto={320} />}>
          <FormularioEntrar />
        </Suspense>
        <p className={ui.nota} style={{ textAlign: 'center' }}>
          DORA es para mayores de 18. Los estudiantes de colegio participan a través de su institución.
        </p>
        <PieLegal />
      </div>
    </main>
  );
}
