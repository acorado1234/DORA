/**
 * PÁGINA PANEL DE LA COMUNIDAD: quien creó una comunidad abierta ve su convocatoria real de los
 * últimos 90 días en 3 cifras grandes (se apuntaron, llegaron, volvieron). Cifras que no se
 * inflan: la base no cuenta a quien organiza, ni cuentas nuevas, ni llegadas sin verificar.
 * De 1 a 2 se dice "pocas". Nunca quién. Sin gráficos todavía. Desde 10 que llegaron, el hito celebrado (s72-1)
 * con "Compartir" (s72-2): solo quien la creó lo ve, y nunca en una comunidad de institución.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { HitoCelebrado } from '@/componentes/hitos/HitoCelebrado';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { obtenerComunidad } from '@/datos/comunidades';
import { direccionPublica } from '@/datos/direccion';
import { conteosDelPanel } from '@/datos/panel';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { hitoDeComunidad, puedeCompartirHitoDeComunidad, textoParaCompartirHitoDeComunidad } from '@/dominio/hitos';
import { cifrasDelPanel, tasaDelPanel, tituloDelPanel } from '@/dominio/panel';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './panel.module.css';

export const metadata: Metadata = { title: 'Panel de la comunidad' };

async function Contenido({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { perfil } = await exigirPerfil();
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) notFound();
  const volver = <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}`}>Volver a la comunidad</Link>;
  if (comunidad.creadaPor !== perfil.id || comunidad.tipo !== 'abierta') {
    return <div className={ui.columna}><div className={ui.tarjeta}><p className={ui.titulo}>Solo quien creó la comunidad ve su panel</p></div>{volver}</div>;
  }
  const [conteos, direccion] = await Promise.all([conteosDelPanel(comunidad.id), direccionPublica(`/comunidades/${comunidad.slug}`)]);
  const comparte = puedeCompartirHitoDeComunidad({ esQuienLaCreo: comunidad.creadaPor === perfil.id, tipo: comunidad.tipo });
  const tasa = conteos && tasaDelPanel(conteos);
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>{comunidad.nombre}</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>{tituloDelPanel(comunidad.deCreador)}</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>Convocatoria real, lista para mostrar a una marca.</p>
      </div>
      {conteos === null
        ? <div className={ui.tarjeta}><p className={ui.nota}>No pudimos leer el panel. Probá de nuevo en un momento.</p></div>
        : (
          <ul className={estilos.cifras} aria-label="Cifras de la comunidad">
            {cifrasDelPanel(conteos).map((c) => (
              <li key={c.nombre} className={estilos.cifra}>
                <b className={estilos.numero}>{c.cifra}</b>
                <span className={estilos.nombre}>{c.nombre}</span>
              </li>
            ))}
          </ul>
        )}
      {conteos && (
        <HitoCelebrado texto={hitoDeComunidad(conteos.llegaron)} detalle="En los últimos 90 días, con «Ya llegué» verificado."
          compartir={comparte ? textoParaCompartirHitoDeComunidad(comunidad.nombre, conteos.llegaron, direccion) : null} />
      )}
      {tasa !== null && <p className={ui.nota}>De cada 100 que se apuntaron, llegaron {tasa}.</p>}
      <p className={ui.nota}>
        Últimos 90 días. Cuenta solo quien llegó con «Ya llegué» verificado, sin quien organiza ni cuentas nuevas.
        De 1 a 2 decimos «pocas» para que nadie se pueda reconocer.
      </p>
      {volver}
    </div>
  );
}

export default function PaginaPanelDeComunidad({ params }: { params: Promise<{ slug: string }> }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido params={params} />
    </Suspense>
  );
}
