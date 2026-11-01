/**
 * PÁGINA ADMIN · REPORTES: publicaciones del muro que alguien reportó, con sus motivos y cuántas
 * personas. Con 3, ya están ocultas. El admin la deja o la oculta. Solo admins.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { NavegacionAdmin } from '@/componentes/navegacion/NavegacionAdmin';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { soyAdmin } from '@/datos/lugares';
import { publicacionesReportadas, type PublicacionReportada } from '@/datos/publicaciones';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { haceCuanto } from '@/dominio/publicaciones';
import ui from '@/componentes/ui/ui.module.css';
import { resolverReporteAccion } from './acciones';
import estilos from './reportes.module.css';

export const metadata: Metadata = { title: 'Reportes' };

function Fila({ p, ahora }: { p: PublicacionReportada; ahora: Date }) {
  return (
    <li className={estilos.fila}>
      <span className={ui.nota}>
        {p.autorNombre} · {haceCuanto(new Date(p.creada), ahora)}
        {p.comunidad && <> · <Link href={`/comunidades/${p.comunidad.slug}`}>{p.comunidad.nombre}</Link></>}
      </span>
      <p className={estilos.texto}>{p.texto}</p>
      <b>{p.personas === 1 ? '1 persona la reportó' : `${p.personas} personas la reportaron`}{p.oculta ? ' · ya está oculta' : ''}</b>
      <ul className={estilos.motivos} aria-label="Motivos">{p.motivos.map((m) => <li key={m}>{m}</li>)}</ul>
      <div className={ui.dos}>
        <form action={resolverReporteAccion.bind(null, p.id, false)}>
          <button type="submit" className={`${ui.boton} ${ui.suave} ${ui.bloque}`}>Dejarla</button>
        </form>
        <form action={resolverReporteAccion.bind(null, p.id, true)}>
          <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Ocultarla</button>
        </form>
      </div>
    </li>
  );
}

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) {
    return <div className={ui.tarjeta}><p className={ui.titulo}>Esta página no está disponible</p></div>;
  }
  const reportadas = await publicacionesReportadas();
  const ahora = new Date();
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Reportes</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>Publicaciones reportadas. Con 3 personas se ocultan solas hasta que las revisés.</p>
        <NavegacionAdmin actual="/admin/reportes" />
      </div>
      {reportadas.length === 0
        ? <div className={ui.tarjeta}><p className={ui.nota}>No hay reportes por revisar.</p></div>
        : <ul className={estilos.lista} aria-label="Publicaciones reportadas">{reportadas.map((p) => <Fila key={p.id} p={p} ahora={ahora} />)}</ul>}
    </div>
  );
}

export default function PaginaReportes() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 360 }} />}>
      <Contenido />
    </Suspense>
  );
}
