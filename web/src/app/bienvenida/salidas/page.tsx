/**
 * PASO OPCIONAL "SUBÍ LO QUE YA HICISTE" (s26-3): sale una sola vez, al terminar el perfil en 1 minuto.
 * Reusa la subida de Mis salidas (componentes/perfil/SubirSalidas.tsx). "Después" siempre está a la vista
 * y lleva a Inicio: nunca traba la entrada. La regla de cuándo sale vive en dominio/invitar-salidas.ts.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Marca } from '@/componentes/marca/Marca';
import { SubirSalidas } from '@/componentes/perfil/SubirSalidas';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { TEXTOS_INVITAR_SALIDAS as T } from '@/dominio/invitar-salidas';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: T.pasoTitulo };

async function Contenido() {
  await exigirPerfil();
  return <SubirSalidas />;
}

export default function PaginaPasoSalidas() {
  return (
    <main className={ui.pantalla}>
      <div className={ui.columna}>
        <div style={{ alignSelf: 'center' }}><Marca tamano="chica" /></div>
        <section className={ui.tarjeta} aria-labelledby="paso-salidas-titulo">
          <h1 id="paso-salidas-titulo" className={ui.titulo}>{T.pasoTitulo}</h1>
          <p className={ui.nota}>{T.pasoDetalle}</p>
          {leerConfigSupabase() ? (
            <Suspense fallback={<Esqueleto alto={120} />}>
              <Contenido />
            </Suspense>
          ) : (
            <AvisoSinConfig />
          )}
        </section>
        <Link href="/inicio" className={`${ui.boton} ${ui.suave}`}>{T.pasoDespues}</Link>
      </div>
    </main>
  );
}
