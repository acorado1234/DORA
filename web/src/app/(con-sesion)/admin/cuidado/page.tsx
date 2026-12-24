/**
 * PÁGINA ADMIN · CUIDADO: cada "Algo no estuvo bien" que alguien contestó en privado después de
 * unas ganas en persona, con quién lo dijo y qué pasó (si lo contó), y las salidas tempranas
 * ("Me voy, todo bien") de los últimos 14 días, solo con el primer nombre. Quien organiza nunca lo ve.
 * Arriba, si hay, los presenciales que volvieron a revisión por un reporte (s67-2), con el mismo Aprobar de /admin/revisar.
 * Solo admins (la base no se lo da a nadie más).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { SegunLoLeido } from '@/componentes/ui/SegunLoLeido';
import { ListaPorRevisar } from '@/componentes/eventos/ListaPorRevisar';
import { algoNoEstuvoBien, eventosPorRevisar, type AlgoNoBien, type EventoPorRevisar } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { salidasTempranasRecientes } from '@/datos/salidas';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { fechaCorta } from '@/dominio/eventos';
import { DIAS_DE_SALIDAS_EN_CUIDADO, TEXTOS_PARA_IRSE, textoCuandoSeFue, type SalidaParaCuidado } from '@/dominio/me-quiero-ir';
import { haceCuanto } from '@/dominio/publicaciones';
import { esperanPorReporte, TEXTO_ESPERA_POR_REPORTE } from '@/dominio/revision-por-reporte';
import { NoDisponible } from '@/componentes/ui/NoDisponible';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './cuidado.module.css';

export const metadata: Metadata = { title: 'Cuidado' };

function Fila({ c, ahora }: { c: AlgoNoBien; ahora: Date }) {
  return (
    <li className={estilos.fila}>
      <Link href={`/eventos/${c.eventoId}`}><b>{c.titulo}</b></Link>
      <span className={ui.nota}>{fechaCorta(c.iniciaEn)} · lo contó {c.nombre} · {haceCuanto(c.creado, ahora)}</span>
      {c.detalle ? <p className={estilos.detalle}>{c.detalle}</p> : <span className={ui.nota}>Sin detalle.</span>}
    </li>
  );
}

/** Los presenciales que volvieron a revisión por un reporte: se aprueban aquí mismo, con el flujo de /admin/revisar. */
function EsperanPorReporte({ eventos, ahora }: { eventos: EventoPorRevisar[]; ahora: Date }) {
  if (eventos.length === 0) return null;
  return (
    <section className={ui.columna} aria-labelledby="espera-por-reporte">
      <div>
        <h2 id="espera-por-reporte" className={ui.subtitulo}>{TEXTO_ESPERA_POR_REPORTE}</h2>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Quien organiza solo sabe que una persona lo mira primero. Leé lo que contaron abajo antes de decidir.
        </p>
      </div>
      <ListaPorRevisar eventos={eventos} ahora={ahora} porReporte={eventos.map((e) => e.id)} nombre="Esperan por un reporte" />
    </section>
  );
}

function FilaSalida({ s, ahora }: { s: SalidaParaCuidado; ahora: Date }) {
  return (
    <li className={estilos.fila}>
      <Link href={`/eventos/${s.eventoId}`}><b>{s.titulo}</b></Link>
      <span className={ui.nota}>{fechaCorta(s.iniciaEn)} · {s.nombre} · {haceCuanto(s.creada, ahora)}</span>
      <span>“{TEXTOS_PARA_IRSE.todo_bien}” · {textoCuandoSeFue(s)}</span>
    </li>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) {
    return <NoDisponible />;
  }
  const [casos, salidas, porRevisar] = await Promise.all([algoNoEstuvoBien(), salidasTempranasRecientes(), eventosPorRevisar()]);
  const ahora = new Date();
  const reportados = casos.cargo ? casos.filas.flatMap((c) => (c.organizadorId ? [c.organizadorId] : [])) : [];
  const esperan = esperanPorReporte(porRevisar, reportados);
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Cuidado</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Lo que alguien contó en privado después de un encuentro. Quien organiza no lo ve.
        </p>
        <NavegacionAdmin actual="/admin/cuidado" />
      </div>
      <EsperanPorReporte eventos={esperan} ahora={ahora} />
      <SegunLoLeido lista={casos} que="los casos de cuidado" href="/admin/cuidado" vacio="Nadie contó que algo no estuvo bien.">
        {(filas) => <ul className={estilos.lista} aria-label="Algo no estuvo bien">{filas.map((c, i) => <Fila key={`${c.eventoId}-${i}`} c={c} ahora={ahora} />)}</ul>}
      </SegunLoLeido>
      <section className={ui.columna} aria-labelledby="salidas-tempranas">
        <div>
          <h2 id="salidas-tempranas" className={ui.subtitulo}>Se fueron temprano</h2>
          <p className={ui.nota} style={{ marginTop: 4 }}>
            Últimos {DIAS_DE_SALIDAS_EN_CUIDADO} días. Irse está bien; sirve para ver si un encuentro se repite.
          </p>
        </div>
        {salidas.length === 0
          ? <div className={ui.tarjeta}><p className={ui.nota}>Nadie se fue temprano en estos {DIAS_DE_SALIDAS_EN_CUIDADO} días.</p></div>
          : <ul className={estilos.lista} aria-label="Se fueron temprano">{salidas.map((s) => <FilaSalida key={`${s.eventoId}-${s.creada.getTime()}`} s={s} ahora={ahora} />)}</ul>}
      </section>
    </div>
  );
}

export default function PaginaCuidado() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={360} />}>
      <Contenido />
    </Suspense>
  );
}
