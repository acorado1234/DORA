/**
 * PÁGINA "LO QUE MOVIÓ TU COLEGIO" (s74-2): quien administra una comunidad oficial verificada ve, de solo
 * lectura, las cifras del mes (encuentros armados, llegaron, volvieron y por tipo de ganas), lo que viene
 * (ganas que se están armando) y una tarjeta para compartir por WhatsApp, solo si hay algo que celebrar.
 * La base esconde toda cifra con menos de 5 personas; con todo escondido se dice TEXTO_TODAVIA_POCOS.
 * Nunca nombres ni filas por persona. Un miembro común no ve nada de esto.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { BotonCompartir } from '@/componentes/compartir/BotonCompartir';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { obtenerComunidad } from '@/datos/comunidades';
import { eventosDeComunidad } from '@/datos/eventos';
import { resumenDelMes, soyGestorVerificado } from '@/datos/resumen-colegio';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { buscarArea } from '@/dominio/catalogos';
import {
  cifrasDelMes, hayAlgoQueCelebrar, loQueViene, nombreDelMes, primerDiaDelMes, textoParaCompartirElMes, tiposConNombre, TEXTO_TODAVIA_POCOS,
} from '@/dominio/resumen-colegio';
import ui from '@/componentes/ui/ui.module.css';
import panel from '../panel/panel.module.css';
import estilos from './mes.module.css';

export const metadata: Metadata = { title: 'Lo que movió tu colegio' };

const nombreDeArea = (id: string) => buscarArea(id)?.nombre;
const dia = new Intl.DateTimeFormat('es-GT', { timeZone: 'America/Guatemala', weekday: 'short', day: 'numeric', month: 'short' });

async function Contenido({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await exigirPerfil();
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) notFound();
  const volver = <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}`}>Volver a la comunidad</Link>;
  const puede = comunidad.tipo === 'institucion' && (await soyGestorVerificado(comunidad.id));
  if (!puede) {
    return <div className={ui.columna}><div className={ui.tarjeta}><p className={ui.titulo}>Solo quien administra la comunidad oficial ve este resumen</p></div>{volver}</div>;
  }
  const ahora = new Date();
  const mes = nombreDelMes(ahora);
  const [resumen, eventos] = await Promise.all([resumenDelMes(comunidad.id, primerDiaDelMes(ahora)), eventosDeComunidad(comunidad.id)]);
  const vienen = loQueViene(eventos, ahora);
  const cifras = resumen ? cifrasDelMes(resumen) : [];
  const tipos = resumen ? tiposConNombre(resumen.porTipo, nombreDeArea) : [];
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>{comunidad.nombre}</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Lo que movió tu colegio en {mes}</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>Cuenta solo quien llegó con «Ya llegué» verificado, sin quien organiza.</p>
      </div>
      {resumen === null && <div className={ui.tarjeta}><p className={ui.nota}>No pudimos leer el mes. Probá de nuevo en un momento.</p></div>}
      {resumen && !hayAlgoQueCelebrar(resumen) && <div className={ui.tarjeta}><p className={ui.nota}>{TEXTO_TODAVIA_POCOS}</p></div>}
      {resumen && hayAlgoQueCelebrar(resumen) && (
        <>
          <ul className={panel.cifras} aria-label="Cifras del mes">
            {cifras.map((c) => (
              <li key={c.texto} className={panel.cifra}>
                <b className={panel.numero}>{c.numero}</b>
                <span className={panel.nombre}>{c.texto}</span>
              </li>
            ))}
          </ul>
          {tipos.length > 0 && (
            <section className={ui.tarjeta} aria-label="Por tipo de ganas">
              <p className={ui.eyebrow}>Por tipo de ganas</p>
              <ul className={estilos.lista}>
                {tipos.map((t) => <li key={t.area} className={estilos.fila}><span>{t.area}</span><b>{t.encuentros}</b></li>)}
              </ul>
            </section>
          )}
          <BotonCompartir texto={textoParaCompartirElMes(comunidad.nombre, mes, cifras)} className={`${ui.boton} ${ui.bloque}`}>
            Compartir el mes por WhatsApp
          </BotonCompartir>
        </>
      )}
      <section className={ui.tarjeta} aria-label="Lo que viene">
        <p className={ui.eyebrow}>Lo que viene</p>
        {vienen.length === 0
          ? <p className={ui.nota}>Todavía no hay ganas armándose. Cuando alguien tire unas, aparecen aquí.</p>
          : (
            <ul className={estilos.lista}>
              {vienen.map((e) => (
                <li key={e.id}><Link className={estilos.fila} href={`/eventos/${e.id}`}><span>{e.titulo}</span><span className={ui.nota}>{dia.format(e.iniciaEn)}</span></Link></li>
              ))}
            </ul>
          )}
      </section>
      <p className={ui.nota}>Si un número tiene menos de 5 personas, no lo mostramos, para que nadie se pueda reconocer.</p>
      {volver}
    </div>
  );
}

export default function PaginaLoQueMovioTuColegio({ params }: { params: Promise<{ slug: string }> }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido params={params} />
    </Suspense>
  );
}
