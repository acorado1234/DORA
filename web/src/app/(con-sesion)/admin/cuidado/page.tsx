/**
 * PÁGINA ADMIN · CUIDADO: cada "Algo no estuvo bien" que alguien contestó en privado después de
 * unas ganas en persona, con quién lo dijo y qué pasó (si lo contó). Quien organiza nunca lo ve.
 * Solo admins (la base no se lo da a nadie más).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { algoNoEstuvoBien, type AlgoNoBien } from '@/datos/eventos';
import { soyAdmin } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { fechaCorta } from '@/dominio/eventos';
import { haceCuanto } from '@/dominio/publicaciones';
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

async function Contenido() {
  await exigirPerfil();
  if (!(await soyAdmin())) {
    return <div className={ui.tarjeta}><p className={ui.titulo}>Esta página no está disponible</p></div>;
  }
  const casos = await algoNoEstuvoBien();
  const ahora = new Date();
  return (
    <div className={ui.columna}>
      <div>
        <p className={ui.eyebrow}>Admin</p>
        <h1 className={ui.titulo} style={{ margin: '6px 0 0' }}>Cuidado</h1>
        <p className={ui.nota} style={{ marginTop: 4 }}>
          Lo que alguien contó en privado después de un encuentro. Quien organiza no lo ve. <Link href="/admin/revisar">Por revisar</Link> · <Link href="/admin/lugares">Lugares</Link> · <Link href="/admin/resultados">Resultados</Link>
        </p>
      </div>
      {casos.length === 0
        ? <div className={ui.tarjeta}><p className={ui.nota}>Nadie contó que algo no estuvo bien.</p></div>
        : <ul className={estilos.lista} aria-label="Algo no estuvo bien">{casos.map((c, i) => <Fila key={`${c.eventoId}-${i}`} c={c} ahora={ahora} />)}</ul>}
    </div>
  );
}

export default function PaginaCuidado() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 360 }} />}>
      <Contenido />
    </Suspense>
  );
}
