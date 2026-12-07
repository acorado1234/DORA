/**
 * PÁGINA "+" · TENGO GANAS DE…: la entrada principal para tirar unas ganas desde cualquier lado.
 * Primero se elige con qué comunidad (las ganas viven dentro de una) y después sigue el
 * formulario de siempre (comunidades/[slug]/eventos/nuevo). Sin comunidades, dice cómo empezar.
 * Con ?idea=<id> (desde "Ideas para esta semana"), la idea viaja al formulario para que arranque lleno.
 * "Noche viva": cada comunidad se enciende con la luz de su interés (luzDeInteres + ui.encendida).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';
import { luzDeInteres } from '@/componentes/ui/luz';
import { misComunidades, type Comunidad } from '@/datos/comunidades';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { faltanParaNacer, nacio } from '@/dominio/comunidades';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/comunidades/comunidades.module.css';
import { NACE } from '@/dominio/catalogos';
import { buscarIdea } from '@/dominio/ideas';

export const metadata: Metadata = { title: 'Tengo ganas de…' };

function Opcion({ comunidad, idea }: { comunidad: Comunidad; idea: string | null }) {
  const lista = nacio(comunidad);
  const faltan = faltanParaNacer(comunidad);
  const detalle = lista ? `${comunidad.miembros} miembros` : faltan === 1 ? 'Falta 1 persona para que nazca' : `Faltan ${faltan} personas para que nazca`;
  return (
    <li>
      <Link className={`${estilos.eleccion} ${ui.encendida}`} data-lista={lista} style={luzDeInteres(comunidad.area)}
        href={lista ? `/comunidades/${comunidad.slug}/eventos/nuevo${idea ? `?idea=${idea}` : ''}` : `/comunidades/${comunidad.slug}`}>
        <i aria-hidden="true" style={{ background: comunidad.color ?? undefined }} />
        <span><b>{comunidad.nombre}</b><span>{detalle}</span></span>
      </Link>
    </li>
  );
}

type Busqueda = Promise<{ idea?: string | string[] }>;

async function Contenido({ busqueda }: { busqueda: Busqueda }) {
  const { idea: pedida } = await busqueda;
  const idea = typeof pedida === 'string' ? buscarIdea(pedida) ?? null : null;
  const { perfil } = await exigirPerfil();
  const comunidades = await misComunidades(perfil.id, 30);

  if (comunidades.length === 0) {
    return (
      <EstadoVacio titulo="Primero unite a una comunidad" texto="Las ganas se arman dentro de una comunidad. Uní a una o creá la tuya."
        accion={{ texto: 'Explorar comunidades', href: '/comunidades' }} />
    );
  }

  return (
    <div className={ui.tarjeta}>
      <p className={ui.eyebrow}>Tengo ganas de…</p>
      <h1 className={ui.tituloGrande}>¿Con qué comunidad?</h1>
      {idea && <p className={ui.nota}>Idea: <b>{idea.titulo}</b></p>}
      <ul className={estilos.elecciones} aria-label="Tus comunidades">
        {comunidades.map((c) => <Opcion key={c.id} comunidad={c} idea={idea?.id ?? null} />)}
      </ul>
      <p className={ui.nota}>¿Ganas de algo distinto? <Link href="/comunidades/nueva">Creá una comunidad</Link>: nace con {NACE}.</p>
    </div>
  );
}

export default function PaginaTengoGanas({ searchParams }: { searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={320} />}>
      <Contenido busqueda={searchParams} />
    </Suspense>
  );
}
