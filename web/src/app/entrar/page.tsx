/**
 * PÁGINA ENTRAR: Google o correo + código de 6 dígitos. Es pública.
 * Con ?para=ganas, avisa que después de entrar vuelve a las ganas que abrió.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { FormularioEntrar } from '@/componentes/formularios/FormularioEntrar';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Entrar' };

type Busqueda = Promise<{ para?: string | string[] }>;

/** Si viene de unas ganas abiertas sin cuenta, se le dice que vuelve directo ahí. */
async function AvisoParaGanas({ busqueda }: { busqueda: Busqueda }) {
  const { para } = await busqueda;
  if (para !== 'ganas') return null;
  return <p className={ui.exito} role="status">Entrá para sumarte. Después volvés directo a esas ganas.</p>;
}

export default function PaginaEntrar({ searchParams }: { searchParams: Busqueda }) {
  return (
    <main className={ui.pantalla}>
      <div className={ui.columna}>
        <Link href="/" aria-label="Volver al inicio" style={{ alignSelf: 'center' }}>
          <Marca tamano="chica" />
        </Link>
        <Suspense fallback={null}>
          <AvisoParaGanas busqueda={searchParams} />
        </Suspense>
        <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 320 }} />}>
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
