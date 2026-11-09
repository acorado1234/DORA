/**
 * PÁGINA AVISOS: lo que pasó con tus ganas (faltan 2, se armó, aprobadas, no publicadas).
 * Cada aviso lleva a sus ganas (o, para el equipo de DORA, a Cuidado). Al abrir la página, los nuevos se marcan como leídos.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { marcarTodosLeidos, misAvisos } from '@/datos/avisos';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { enlaceDeAviso, textoDeAviso } from '@/dominio/avisos';
import { haceCuanto } from '@/dominio/publicaciones';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './avisos.module.css';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';

export const metadata: Metadata = { title: 'Avisos' };

async function Lista() {
  await exigirPerfil();
  const avisos = await misAvisos();
  if (avisos.some((a) => !a.leido)) await marcarTodosLeidos();
  if (avisos.length === 0) {
    return (
      <EstadoVacio titulo="Nada nuevo por ahora" texto="Cuando a tus ganas les falten 2 o se armen, aparece aquí."
        principal={{ texto: 'Ver lo que hay cerca', href: '/inicio' }} />
    );
  }
  const ahora = new Date();
  return (
    <ul className={estilos.lista} aria-label="Avisos">
      {avisos.map((a) => (
        <li key={a.id}>
          <Link href={enlaceDeAviso(a.tipo, a.eventoId)} className={estilos.fila} data-nuevo={!a.leido}>
            <i aria-hidden="true" />
            <span><b>{textoDeAviso(a.tipo, a.titulo, a.quien ?? undefined)}</b><span>{haceCuanto(a.creado, ahora)}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function PaginaAvisos() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <div className={ui.columna}>
      <h1 className={ui.titulo} style={{ fontSize: 22 }}>Avisos</h1>
      <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 200 }} />}>
        <Lista />
      </Suspense>
    </div>
  );
}
