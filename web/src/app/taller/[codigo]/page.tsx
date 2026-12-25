/**
 * GANAS DEL TALLER (/taller/CODIGO): el enlace que se comparte en un taller con colegios. Pública: se abre sin cuenta.
 * Arriba "Te invitó el taller de …" y la tarjeta de sus ganas. El proxy recuerda el taller para anotarlo al crear el perfil.
 * Un código que no existe o un taller apagado nunca deja la página vacía: muestra ganas cerca o "Armá la primera".
 * Solo adultos: sumarse pide cuenta; las ganas de estudiantes nunca salen aquí (taller_por_codigo).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { RecienLlegue } from '@/componentes/eventos/RecienLlegue';
import { TeInvitoElTaller } from '@/componentes/eventos/TeInvitoElTaller';
import { PieLegal } from '@/componentes/legal/PieLegal';
import { Marca } from '@/componentes/marca/Marca';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { ganasPorArmarse } from '@/datos/publico';
import { tallerPorCodigo } from '@/datos/talleres';
import { ganasParaRecienLlegado } from '@/dominio/recien-llegue';
import navegacion from '@/componentes/navegacion/navegacion.module.css';
import ui from '@/componentes/ui/ui.module.css';

const TITULO = 'Te invitaron a DORA';
const DESCRIPCION = 'Las ganas de tu taller: sumate y te avisamos cuando se arme.';

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  openGraph: { title: TITULO, description: DESCRIPCION, siteName: 'DORA', locale: 'es_GT', type: 'website' },
};

type Parametros = Promise<{ codigo: string }>;

async function Contenido({ parametros }: { parametros: Parametros }) {
  const { codigo } = await parametros;
  const [taller, ganas] = await Promise.all([tallerPorCodigo(codigo), ganasPorArmarse()]);
  if (taller && taller !== 'error') {
    return <TeInvitoElTaller nombre={taller.nombre} eventoId={taller.eventoId} ganas={ganas?.find((g) => g.id === taller.eventoId) ?? null} />;
  }
  return (
    <>
      <h1 className={ui.tituloGrande}>{taller === 'error' ? 'No pudimos abrir el taller' : 'Este enlace de taller ya no está activo'}</h1>
      <p className={ui.nota}>Mientras tanto, estas son ganas que se están armando cerca.</p>
      <RecienLlegue ganas={ganas && ganasParaRecienLlegado(ganas, null)} />
    </>
  );
}

export default function PaginaTaller({ params }: { params: Parametros }) {
  return (
    <>
      <header className={navegacion.encabezado}>
        <div>
          <Link href="/" aria-label="Ir a DORA" style={{ display: 'inline-block' }}><Marca tamano="chica" /></Link>
        </div>
      </header>
      <main className={navegacion.contenido}>
        <Suspense fallback={<><Esqueleto alto={60} /><Esqueleto alto={150} /></>}>
          <Contenido parametros={params} />
        </Suspense>
        <p className={ui.nota}>Siempre en un lugar público o en línea, y nunca a solas: se hace cuando se junta la gente que hace falta.</p>
        <p className={ui.nota} style={{ textAlign: 'center' }}>
          Solo para mayores de 18. <Link href="/familias">Cómo cuida DORA</Link>
        </p>
        <PieLegal />
      </main>
    </>
  );
}
