/**
 * PÁGINA ADMIN · RESULTADOS: de cada encuentro en persona que ya empezó, si se armó, cuántos se
 * sumaron, cuántos llegaron y cuántos con ✓ (verificados por el teléfono). Solo números por
 * encuentro, nada por persona. Es la base de los cálculos tipo Waze. Solo admins.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { resultadosDeEncuentros, type ResultadoEncuentro } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { fechaCorta, tasaDeLlegada, textoLlegaron } from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './resultados.module.css';

export const metadata: Metadata = { title: 'Resultados' };

function Fila({ r }: { r: ResultadoEncuentro }) {
  const tasa = tasaDeLlegada(r.llegaron, r.sumados);
  return (
    <li className={estilos.fila}>
      <div className={estilos.encabezado}>
        <Link href={`/eventos/${r.eventoId}`}><b>{r.titulo}</b></Link>
        <span className={estilos.estado} data-armo={r.seArmo}>{r.seArmo ? 'Se armó' : 'No se armó'}</span>
      </div>
      <span className={ui.nota}>{fechaCorta(r.iniciaEn)}</span>
      <dl className={estilos.numeros}>
        <div><dt>Sumados</dt><dd>{r.sumados}<small> / {r.minimo}</small></dd></div>
        <div><dt>Llegaron</dt><dd>{r.llegaron}{tasa !== null && <small> · {tasa}%</small>}</dd></div>
        <div><dt>Con ✓</dt><dd>{r.verificados}</dd></div>
      </dl>
      <span className={ui.nota}>{textoLlegaron(r.llegaron, r.sumados)}</span>
    </li>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) {
    return <div className={ui.tarjeta}><p className={ui.titulo}>Esta página no está disponible</p></div>;
  }
  const resultados = await resultadosDeEncuentros();
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Resultados</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Encuentros en persona que ya empezaron. Solo números, nada por persona. <Link href="/admin/revisar">Por revisar</Link> · <Link href="/admin/lugares">Lugares</Link> · <Link href="/admin/cuidado">Cuidado</Link>
        </p>
      </div>
      {resultados.length === 0
        ? <div className={ui.tarjeta}><p className={ui.nota}>Todavía no pasó ningún encuentro en persona.</p></div>
        : <ul className={estilos.lista} aria-label="Resultados de encuentros">{resultados.map((r) => <Fila key={r.eventoId} r={r} />)}</ul>}
    </div>
  );
}

export default function PaginaResultados() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 360 }} />}>
      <Contenido />
    </Suspense>
  );
}
