/**
 * PÁGINA ADMIN · RESULTADOS: de cada encuentro en persona que ya empezó, si se armó, cuántos se
 * sumaron, cuántos llegaron y cuántos con ✓ (verificados por el teléfono). Solo números por
 * encuentro, nada por persona. Es la base de los cálculos tipo Waze. Arriba, "Sin confirmar a las 12 h":
 * quienes llegaron y no contestaron "¿Todo bien?" (solo el número). Solo admins.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { SegunLoLeido } from '@/componentes/ui/SegunLoLeido';
import { resultadosDeEncuentros, sinConfirmarA12h, type ListaLeida, type ResultadoEncuentro, type SinConfirmar } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { fechaCorta, tasaDeLlegada, textoLlegaron } from '@/dominio/eventos';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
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

function FilaSinConfirmar({ s }: { s: SinConfirmar }) {
  return (
    <li className={estilos.fila}>
      <div className={estilos.encabezado}>
        <Link href={`/eventos/${s.eventoId}`}><b>{s.titulo}</b></Link>
        <span className={estilos.estado} data-armo={s.sinConfirmar === 0}>{s.sinConfirmar} sin confirmar</span>
      </div>
      <span className={ui.nota}>{fechaCorta(s.iniciaEn)} · llegaron {s.llegaron}</span>
    </li>
  );
}

/** Quienes llegaron y, 12 h después del fin, no contestaron "¿Todo bien?". Solo números por encuentro. */
function SinConfirmarA12h({ lista }: { lista: ListaLeida<SinConfirmar> }) {
  return (
    <section className={ui.columna} aria-labelledby="sin-confirmar">
      <div>
        <h2 id="sin-confirmar" className={estilos.subtitulo}>Sin confirmar a las 12 h</h2>
        <p className={ui.nota} style={{ marginTop: 4 }}>Llegaron y no contestaron «¿Todo bien?». Últimas 48 h.</p>
      </div>
      <SegunLoLeido lista={lista} que="quiénes quedaron sin confirmar" href="/admin/resultados" vacio="Nadie quedó sin confirmar.">
        {(filas) => <ul className={estilos.lista} aria-label="Sin confirmar a las 12 h">{filas.map((s) => <FilaSinConfirmar key={s.eventoId} s={s} />)}</ul>}
      </SegunLoLeido>
    </section>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) {
    return <NoDisponible />;
  }
  const [resultados, sinConfirmar] = await Promise.all([resultadosDeEncuentros(), sinConfirmarA12h()]);
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Resultados</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Encuentros en persona que ya empezaron. Solo números, nada por persona.
        </p>
        <NavegacionAdmin actual="/admin/resultados" />
      </div>
      <SinConfirmarA12h lista={sinConfirmar} />
      {resultados.length === 0
        ? <div className={ui.tarjeta}><p className={ui.nota}>Todavía no pasó ningún encuentro en persona.</p></div>
        : <ul className={estilos.lista} aria-label="Resultados de encuentros">{resultados.map((r) => <Fila key={r.eventoId} r={r} />)}</ul>}
    </div>
  );
}

export default function PaginaResultados() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}
