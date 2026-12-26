/**
 * PANTALLA DEL TALLER (s70-2): /taller/CODIGO/pantalla, la que se proyecta en el salón del taller con colegios.
 * Pública y de solo lectura, sin cuenta. Arriba el QR de /taller/CODIGO; en medio cuántos entraron
 * (la base lo esconde con menos de 5); abajo el título de sus ganas con "Faltan N" o "Se armó".
 * Se refresca sola cada 10 s (PantallaEnVivo). Nunca muestra nombres ni fotos de personas.
 * Esta ruta no anota de dónde llega nadie: el proxy solo recuerda el taller en /taller/CODIGO.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PantallaEnVivo, TallerNoActivo } from '@/componentes/talleres/PantallaEnVivo';
import { Marca } from '@/componentes/marca/Marca';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { direccionPublica } from '@/datos/direccion';
import { qrDeEnlace } from '@/datos/qr';
import { pantallaDelTaller } from '@/datos/talleres';
import { rutaDePantallaDelTaller, rutaDeTaller } from '@/dominio/talleres';
import estilos from '@/componentes/talleres/pantalla.module.css';

export const metadata: Metadata = { title: 'Pantalla del taller', robots: { index: false, follow: false } };

type Parametros = Promise<{ codigo: string }>;

async function Contenido({ parametros }: { parametros: Parametros }) {
  const { codigo } = await parametros;
  const pantalla = await pantallaDelTaller(codigo);
  if (pantalla === null || pantalla === 'error') return <TallerNoActivo error={pantalla === 'error'} />;
  const enlace = await direccionPublica(rutaDeTaller(codigo));
  const qr = await qrDeEnlace(enlace);
  return <PantallaEnVivo inicial={pantalla} datos={`${rutaDePantallaDelTaller(codigo)}/datos`} qr={qr} enlace={enlace.replace(/^https?:\/\//, '')} />;
}

export default function PaginaPantallaDelTaller({ params }: { params: Parametros }) {
  return (
    <main className={estilos.pantalla}>
      <Marca tamano="chica" />
      <Suspense fallback={<Esqueleto alto={420} />}>
        <Contenido parametros={params} />
      </Suspense>
    </main>
  );
}
