/**
 * HOJA DEL TALLER (s76-1): /taller/CODIGO/hoja, la página para imprimir y pegar en el salón o en cada mesa,
 * para cuando no hay proyector y para que siga sirviendo después de la clase.
 * Pública y de solo lectura: nombre del taller, QR de /taller/CODIGO, el enlace escrito y 3 pasos.
 * Sin cifras ni datos de personas. Misma validación que /taller/CODIGO: inactivo o inexistente → TallerNoActivo.
 * Esta ruta no anota de dónde llega nadie: el proxy solo recuerda el taller en /taller/CODIGO.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BotonImprimir } from '@/componentes/talleres/BotonImprimir';
import { TallerNoActivo } from '@/componentes/talleres/PantallaEnVivo';
import { Marca } from '@/componentes/marca/Marca';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { direccionPublica } from '@/datos/direccion';
import { qrDeEnlace } from '@/datos/qr';
import { tallerPorCodigo } from '@/datos/talleres';
import { PASOS_DE_LA_HOJA, rutaDeTaller } from '@/dominio/talleres';
import estilos from '@/componentes/talleres/hoja.module.css';

export const metadata: Metadata = { title: 'Hoja del taller', robots: { index: false, follow: false } };

type Parametros = Promise<{ codigo: string }>;

async function Contenido({ parametros }: { parametros: Parametros }) {
  const { codigo } = await parametros;
  const taller = await tallerPorCodigo(codigo);
  if (taller === null || taller === 'error') return <TallerNoActivo error={taller === 'error'} />;
  const enlace = await direccionPublica(rutaDeTaller(codigo));
  const qr = await qrDeEnlace(enlace);
  const escrito = enlace.replace(/^https?:\/\//, '');
  return (
    <div className={estilos.contenido}>
      <h1 className={estilos.titulo}>{taller.nombre}</h1>
      {/* eslint-disable-next-line @next/next/no-img-element -- el QR es un data URL hecho en el servidor */}
      <img className={estilos.qr} src={qr} alt={`QR para entrar a ${escrito}`} width={360} height={360} />
      <p className={estilos.enlace}>{escrito}</p>
      <ol className={estilos.pasos} aria-label="Cómo entrar">
        {PASOS_DE_LA_HOJA.map((paso) => <li key={paso} className={estilos.paso}>{paso}</li>)}
      </ol>
      <BotonImprimir />
    </div>
  );
}

export default function PaginaHojaDelTaller({ params }: { params: Parametros }) {
  return (
    <main className={estilos.hoja}>
      <div className={estilos.marca}><Marca tamano="chica" /></div>
      <Suspense fallback={<Esqueleto alto={520} />}>
        <Contenido parametros={params} />
      </Suspense>
    </main>
  );
}
