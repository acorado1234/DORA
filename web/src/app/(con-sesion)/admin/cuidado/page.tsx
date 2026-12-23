/**
 * PÁGINA ADMIN · CUIDADO: cada "Algo no estuvo bien" que alguien contestó en privado después de
 * unas ganas en persona, con quién lo dijo y qué pasó (si lo contó), y las salidas tempranas
 * ("Me voy, todo bien") de los últimos 14 días, solo con el primer nombre. Quien organiza nunca lo ve.
 * Solo admins (la base no se lo da a nadie más).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { SegunLoLeido } from '@/componentes/ui/SegunLoLeido';
import { algoNoEstuvoBien, type AlgoNoBien } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { salidasTempranasRecientes } from '@/datos/salidas';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { fechaCorta } from '@/dominio/eventos';
import { DIAS_DE_SALIDAS_EN_CUIDADO, TEXTOS_PARA_IRSE, textoCuandoSeFue, type SalidaParaCuidado } from '@/dominio/me-quiero-ir';
import { haceCuanto } from '@/dominio/publicaciones';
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
  const [casos, salidas] = await Promise.all([algoNoEstuvoBien(), salidasTempranasRecientes()]);
  const ahora = new Date();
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
