/**
 * PÁGINA "+" · TENGO GANAS DE…: la entrada principal para tirar unas ganas desde cualquier lado.
 * Primero se elige con qué comunidad (las ganas viven dentro de una) y después sigue el
 * formulario de siempre (comunidades/[slug]/eventos/nuevo). Sin comunidades, dice cómo empezar.
 * Con ?idea=<id> (desde "Ideas para esta semana"), la idea viaja al formulario para que arranque lleno.
 * Con ?hueco=<id> ("Hay mesa" → "Lo armo"), la mesa viaja igual: el formulario arranca con su lugar, día y hora.
 * Con ?inspirada=<id> ("Ganas de otros lugares" → "Armalas aquí"), viajan solo el título y la modalidad; el lugar lo elegís vos.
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
import { obtenerEvento } from '@/datos/eventos';
import { obtenerHueco } from '@/datos/huecos';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { faltanParaNacer, nacio } from '@/dominio/comunidades';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/comunidades/comunidades.module.css';
import { NACE } from '@/dominio/catalogos';
import { cuandoEs } from '@/dominio/eventos';
import { esIdValido } from '@/dominio/ids';
import { buscarIdea } from '@/dominio/ideas';

export const metadata: Metadata = { title: 'Tengo ganas de…' };

/** Lo que viaja al formulario: una mesa, unas ganas de otro lugar o una idea. */
function siguePara(idea: string | null, hueco: string | null, inspirada: string | null): string {
  if (hueco) return `?hueco=${hueco}`;
  if (inspirada) return `?inspirada=${inspirada}`;
  return idea ? `?idea=${idea}` : '';
}

function Opcion({ comunidad, sigue }: { comunidad: Comunidad; sigue: string }) {
  const lista = nacio(comunidad);
  const faltan = faltanParaNacer(comunidad);
  const detalle = lista ? `${comunidad.miembros} miembros` : faltan === 1 ? 'Falta 1 persona para que nazca' : `Faltan ${faltan} personas para que nazca`;
  return (
    <li>
      <Link className={`${estilos.eleccion} ${ui.encendida}`} data-lista={lista} style={luzDeInteres(comunidad.area)}
        href={lista ? `/comunidades/${comunidad.slug}/eventos/nuevo${sigue}` : `/comunidades/${comunidad.slug}`}>
        <i aria-hidden="true" style={{ background: comunidad.color ?? undefined }} />
        <span><b>{comunidad.nombre}</b><span>{detalle}</span></span>
      </Link>
    </li>
  );
}

type Busqueda = Promise<{ idea?: string | string[]; hueco?: string | string[]; inspirada?: string | string[] }>;

async function Contenido({ busqueda }: { busqueda: Busqueda }) {
  const { idea: pedida, hueco: huecoPedido, inspirada: inspiradaPedida } = await busqueda;
  const idea = typeof pedida === 'string' ? buscarIdea(pedida) ?? null : null;
  const { perfil } = await exigirPerfil();
  const [comunidades, mesa, inspirada] = await Promise.all([
    misComunidades(perfil.id, 30),
    typeof huecoPedido === 'string' && esIdValido(huecoPedido) ? obtenerHueco(huecoPedido) : Promise.resolve(null),
    typeof inspiradaPedida === 'string' && esIdValido(inspiradaPedida) ? obtenerEvento(inspiradaPedida) : Promise.resolve(null),
  ]);

  if (comunidades.length === 0) {
    return (
      <EstadoVacio titulo="Primero unite a una comunidad"
        texto={`${idea ? `“${idea.titulo}” se arma` : 'Las ganas se arman'} dentro de una comunidad. Unite a una o creá la tuya.`}
        accion={{ texto: 'Explorar comunidades', href: '/comunidades' }} />
    );
  }

  return (
    <div className={ui.tarjeta}>
      <p className={ui.eyebrow}>Tengo ganas de…</p>
      <h1 className={ui.tituloGrande}>¿Con qué comunidad?</h1>
      {mesa ? <p className={ui.nota}>Hay mesa: <b>{mesa.lugar}</b>, {cuandoEs(mesa.iniciaEn)}</p>
        : inspirada ? <p className={ui.nota}>Armalas aquí: <b>{inspirada.titulo}</b></p>
          : idea && <p className={ui.nota}>Idea: <b>{idea.titulo}</b></p>}
      <ul className={estilos.elecciones} aria-label="Tus comunidades">
        {comunidades.map((c) => <Opcion key={c.id} comunidad={c} sigue={siguePara(idea?.id ?? null, mesa?.id ?? null, inspirada?.id ?? null)} />)}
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
