/**
 * PÁGINA "+" · TENGO GANAS DE…: la entrada principal para tirar unas ganas desde cualquier lado.
 * Primero se elige con qué comunidad (las ganas viven dentro de una) y después sigue el
 * formulario de siempre (comunidades/[slug]/eventos/nuevo). Quien todavía no tiene comunidades elige entre
 * las que puede entrar ya (comunidadesParaArmar): "Unirme y armarla" la une y sigue al formulario.
 * Si no hay ninguna, dice cómo empezar.
 * Con ?idea=<id> (desde "Ideas para esta semana"), la idea viaja al formulario para que arranque lleno.
 * Con ?hueco=<id> ("Hay mesa" → "Lo armo"), la mesa viaja igual: el formulario arranca con su lugar, día y hora.
 * Con ?inspirada=<id> ("Ganas de otros lugares" → "Armalas aquí"), viajan solo el título y la modalidad; el lugar lo elegís vos.
 * "Noche viva": cada comunidad se enciende con la luz de su interés (luzDeInteres + ui.encendida).
 * Lo que viaja y sus rutas: dominio/desde-donde-armo.ts.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ElegirYUnirme } from '@/componentes/comunidades/ElegirYUnirme';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';
import { luzDeInteres } from '@/componentes/ui/luz';
import { comunidadesAbiertas, misComunidades, type Comunidad } from '@/datos/comunidades';
import { obtenerEvento } from '@/datos/eventos';
import { obtenerHueco } from '@/datos/huecos';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { comunidadesParaArmar, faltanParaNacer, nacio } from '@/dominio/comunidades';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/comunidades/comunidades.module.css';
import { colorDeComunidad, NACE } from '@/dominio/catalogos';
import { leerLoQueViaja, rutaParaArmarEn, type LoQueViaja } from '@/dominio/desde-donde-armo';
import { cuandoEs } from '@/dominio/eventos';
import { buscarIdea } from '@/dominio/ideas';

export const metadata: Metadata = { title: 'Tengo ganas de…' };

function Opcion({ comunidad, viaja }: { comunidad: Comunidad; viaja: LoQueViaja }) {
  const lista = nacio(comunidad);
  const faltan = faltanParaNacer(comunidad);
  const detalle = lista ? `${comunidad.miembros} miembros` : faltan === 1 ? 'Falta 1 persona para que nazca' : `Faltan ${faltan} personas para que nazca`;
  return (
    <li>
      <Link className={`${estilos.eleccion} ${ui.encendida}`} data-lista={lista} style={luzDeInteres(comunidad.area)}
        href={lista ? rutaParaArmarEn(comunidad.slug, viaja) : `/comunidades/${comunidad.slug}`}>
        <i aria-hidden="true" style={{ background: colorDeComunidad(comunidad) }} />
        <span><b>{comunidad.nombre}</b><span>{detalle}</span></span>
      </Link>
    </li>
  );
}

type Busqueda = Promise<{ idea?: string | string[]; hueco?: string | string[]; inspirada?: string | string[] }>;

/** Sin comunidades ni una a la que entrar ya: los dos caminos para empezar, sin un "no" pelado. */
function SinDondeArmar({ queGanas }: { queGanas: string | null }) {
  return (
    <EstadoVacio titulo="Primero unite a una comunidad"
      texto={`${queGanas ? `“${queGanas}” se arma` : 'Las ganas se arman'} dentro de una comunidad, y una comunidad nace con ${NACE} personas. Creá la tuya o sumate a una que está por nacer.`}
      accion={{ texto: 'Crear una comunidad', href: '/comunidades/nueva' }}
      otra={{ texto: 'Ver las que están por nacer', href: '/comunidades' }} />
  );
}

async function Contenido({ busqueda }: { busqueda: Busqueda }) {
  const pedido = leerLoQueViaja(await busqueda);
  const { perfil } = await exigirPerfil();
  const [comunidades, mesa, inspirada] = await Promise.all([
    misComunidades(perfil.id, 30),
    pedido.hueco ? obtenerHueco(pedido.hueco) : Promise.resolve(null),
    pedido.inspirada ? obtenerEvento(pedido.inspirada) : Promise.resolve(null),
  ]);
  const idea = pedido.idea ? buscarIdea(pedido.idea) ?? null : null;
  const viaja: LoQueViaja = { idea: pedido.idea, hueco: mesa?.id ?? null, inspirada: inspirada?.id ?? null };
  const sinComunidades = comunidades.length === 0;
  const paraEntrar = sinComunidades
    ? comunidadesParaArmar(await comunidadesAbiertas(), { areaDeLaIdea: idea?.area ?? null, intereses: perfil.intereses, esAdulto: perfil.esAdulto })
    : [];
  if (sinComunidades && paraEntrar.length === 0) return <SinDondeArmar queGanas={idea?.titulo ?? null} />;

  return (
    <div className={ui.tarjeta}>
      <p className={ui.eyebrow}>Tengo ganas de…</p>
      <h1 className={ui.tituloGrande}>{sinComunidades ? '¿Con qué comunidad la armás?' : '¿Con qué comunidad?'}</h1>
      {mesa ? <p className={ui.nota}>Hay mesa: <b>{mesa.lugar}</b>, {cuandoEs(mesa.iniciaEn)}</p>
        : inspirada ? <p className={ui.nota}>Armalas aquí: <b>{inspirada.titulo}</b></p>
          : idea && <p className={ui.nota}>Idea: <b>{idea.titulo}</b></p>}
      {sinComunidades ? <ElegirYUnirme comunidades={paraEntrar} viaja={viaja} /> : (
        <ul className={estilos.elecciones} aria-label="Tus comunidades">
          {comunidades.map((c) => <Opcion key={c.id} comunidad={c} viaja={viaja} />)}
        </ul>
      )}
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
