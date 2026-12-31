/**
 * PÁGINA INICIO · CERCA: lo primero que ves con sesión y perfil.
 * Arriba de todo, "Ahora" si tenés un encuentro armado en su momento (la misma tarjeta de Mi semana, AhoraDeHoy).
 * Debajo, "Hace un mes" si tu último encuentro fue hace un mes: su foto, "Repetirlo" y la X (componentes/recuerdos/HaceUnMes).
 * Arriba, "Cerca": cada tarjeta encendida con la luz de su interés (diseño "Noche viva"); hasta 10 ganas que todavía se pueden armar (~8 de tus comunidades e intereses
 * y 2 distintas, las de tu zona primero y, entre ellas, las que caen en una hora de DORA; regla elegirCerca en dominio/). Si todavía no tenés ganas (ni tiradas
 * ni sumadas), arriba van hasta 3 de tu zona que ya esperan gente, con "Yo también" a un toque (primerasDeTuZona).
 * Abajo, tu saludo, tus comunidades y salir.
 * "Ideas para esta semana" (sugerencias marcadas "Idea", dominio/ideas.ts, con las "Hay mesa" de la semana primero): arriba si hay pocas ganas reales
 * (menos de POCAS_GANAS), debajo de lo real si hay más. Junto a ellas, "Me gustaría" (18+): un toque para decir qué harías en tu zona.
 * Nunca queda vacía: sin ganas cerca, invita a tirar las primeras; sin comunidades, a explorar o crear.
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';
import { AhoraEnInicio } from '@/componentes/eventos/AhoraDeHoy';
import { IdeasParaEstaSemana } from '@/componentes/eventos/IdeasParaEstaSemana';
import { MeGustaria } from '@/componentes/eventos/MeGustaria';
import { HaceUnMes } from '@/componentes/recuerdos/HaceUnMes';
import { BotonVoy } from '@/componentes/eventos/BotonesEvento';
import { TarjetaEvento } from '@/componentes/eventos/PiezasEvento';
import { idsDeMisComunidades, misComunidades, type Comunidad } from '@/datos/comunidades';
import { ganasParaCerca, misGanas } from '@/datos/eventos';
import { horasDoraDeZona } from '@/datos/horas-dora';
import { huecosDeLaSemana } from '@/datos/huecos';
import { lugaresActivos, type Lugar } from '@/datos/lugares';
import { leerMiZona } from '@/datos/perfiles';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { buscarArea, colorDeComunidad, NACE } from '@/dominio/catalogos';
import { mesasParaIdeas } from '@/dominio/huecos';
import { ideasParaPersona } from '@/dominio/ideas';
import { TEXTO_SOMOS_EN_PERSONA } from '@/dominio/minimos';
import { faltanParaNacer, nacio } from '@/dominio/comunidades';
import { cuandoEs, elegirCerca, primerasDeTuZona } from '@/dominio/eventos';
import { iniciales, primerNombre } from '@/dominio/perfiles';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './inicio.module.css';

export const metadata: Metadata = { title: 'Inicio' };

function estadoComunidad(c: Comunidad): string {
  if (nacio(c)) return 'Ya nació · tirá unas ganas';
  const faltan = faltanParaNacer(c);
  return faltan === 1 ? 'Falta 1 persona para que nazca' : `Faltan ${faltan} personas para que nazca`;
}

function TusComunidades({ comunidades }: { comunidades: Comunidad[] }) {
  if (comunidades.length === 0) {
    return (
      <EstadoVacio titulo="Todavía no estás en ninguna comunidad"
        texto={`Las ganas se arman dentro de una comunidad. Uní a una o creá la tuya: nace con ${NACE}.`}
        accion={{ texto: 'Explorar comunidades', href: '/comunidades' }} />
    );
  }
  return (
    <>
      <p className={ui.etiqueta}>Tus comunidades</p>
      <ul className={estilos.lista} aria-label="Tus comunidades">
        {comunidades.map((c) => (
          <li key={c.id}>
            <Link className={estilos.comunidad} href={nacio(c) ? `/comunidades/${c.slug}/eventos/nuevo` : `/comunidades/${c.slug}`}>
              <i aria-hidden="true" style={{ background: colorDeComunidad(c) }} />
              <span><b>{c.nombre}</b><span className={ui.nota}>{estadoComunidad(c)}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href="/comunidades">Ver todas las comunidades</Link>
    </>
  );
}

/** Con menos ganas reales que esto, las ideas van arriba. */
const POCAS_GANAS = 3;

type GanasDeCerca = Awaited<ReturnType<typeof ganasParaCerca>>[number];
type LugarDe = (id: string | null) => Lugar | null;

/** Para quien todavía no tiene ganas: las de su zona que ya esperan gente, cada una con "Yo también". */
function EsperandoEnTuZona({ ganas, lugarDe, ahora }: { ganas: GanasDeCerca[]; lugarDe: LugarDe; ahora: Date }) {
  return (
    <section className={estilos.esperando} aria-label="Ya esperan gente en tu zona">
      <h2 className={estilos.esperandoTitulo}>Estas ganas ya están esperando gente en tu zona</h2>
      <ul className={estilos.esperandoLista}>
        {ganas.map((e) => (
          <li key={e.id}>
            <TarjetaEvento evento={e} lugar={lugarDe(e.lugarId)} cuando={cuandoEs(e.iniciaEn, ahora)} comunidad={e.comunidad ?? undefined} area={e.area} />
            <BotonVoy eventoId={e.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Cerca({ perfilId, intereses, esAdulto }: { perfilId: string; intereses: string[]; esAdulto: boolean }) {
  const tuZona = leerMiZona(perfilId);
  const [ganas, mias, lugares, zona, propias, huecos, horasDora] = await Promise.all([
    ganasParaCerca(perfilId), idsDeMisComunidades(perfilId), lugaresActivos(), tuZona, misGanas(perfilId, 1), huecosDeLaSemana(),
    tuZona.then(horasDoraDeZona),
  ]);
  const ahora = new Date();
  const lugarDe: LugarDe = (id) => (id ? lugares.find((l) => l.id === id) ?? null : null);
  const conZona = ganas.map((e) => ({ ...e, zona: lugarDe(e.lugarId)?.zona ?? null }));
  const primeras = propias.length === 0 ? primerasDeTuZona(conZona, zona, ahora) : [];
  const enElBloque = new Set(primeras.map((e) => e.id));
  const elegidas = elegirCerca(conZona.filter((e) => !enElBloque.has(e.id)), { misComunidades: mias, intereses, zona, horasDora }, ahora);
  const ideasDeLaSemana = ideasParaPersona(intereses, ahora, esAdulto);
  const ideas = (
    <>
      <IdeasParaEstaSemana ideas={ideasDeLaSemana} mesas={mesasParaIdeas(huecos, zona)} ahora={ahora} />
      {esAdulto && (
        <Suspense fallback={<Esqueleto alto={240} />}>
          <MeGustaria perfilId={perfilId} intereses={intereses} arriba={ideasDeLaSemana} zona={zona} ahora={ahora} />
        </Suspense>
      )}
    </>
  );
  const pocas = primeras.length + elegidas.length < POCAS_GANAS;
  return (
    <section className={estilos.cerca} aria-label="Cerca">
      <h1 className={ui.tituloGrande}>Cerca</h1>
      {pocas && ideas}
      {primeras.length > 0 && <EsperandoEnTuZona ganas={primeras} lugarDe={lugarDe} ahora={ahora} />}
      {elegidas.length === 0 && primeras.length === 0 ? (
        <EstadoVacio titulo="Nadie ha tirado ganas por aquí todavía" texto={`¿Tirás las primeras? ${TEXTO_SOMOS_EN_PERSONA}`}
          accion={{ texto: 'Tengo ganas de…', href: '/ganas/nueva' }} />
      ) : (
        <div className={estilos.cercaLista}>
          {elegidas.map((e) => (
            <TarjetaEvento key={e.id} evento={e} lugar={lugarDe(e.lugarId)} cuando={cuandoEs(e.iniciaEn, ahora)} comunidad={e.comunidad ?? undefined} area={e.area} />
          ))}
        </div>
      )}
      {!pocas && ideas}
    </section>
  );
}

type Busqueda = Promise<{ perfil?: string | string[] }>;

async function Saludo({ busqueda }: { busqueda: Busqueda }) {
  const { perfil } = await exigirPerfil();
  const comunidades = await misComunidades(perfil.id);
  const recienGuardado = (await busqueda).perfil === 'guardado';
  const intereses = perfil.intereses.map(buscarArea).filter((a) => a !== undefined);
  const principal = intereses[0];
  return (
    <>
      <Suspense fallback={null}>
        <AhoraEnInicio perfilId={perfil.id} />
      </Suspense>
      <Suspense fallback={null}>
        <HaceUnMes perfilId={perfil.id} />
      </Suspense>
      <Cerca perfilId={perfil.id} intereses={perfil.intereses} esAdulto={perfil.esAdulto} />
      <section className={ui.tarjeta}>
        {recienGuardado && <p className={ui.exito} role="status">Listo, guardamos tu perfil.</p>}
        <div className={estilos.persona}>
          <span className={estilos.avatar} style={{ background: principal?.color }} aria-hidden="true">{iniciales(perfil.nombre)}</span>
          <div className={estilos.quien}>
            <p className={ui.titulo}>Hola, {primerNombre(perfil.nombre)}</p>
            <p className={ui.nota}>{perfil.rol}</p>
          </div>
          <Link className={estilos.editar} href="/perfil">Editar perfil</Link>
        </div>
        {intereses.length > 0 && (
          <ul className={estilos.intereses} aria-label="Lo que te mueve">
            {intereses.map((a) => (
              <li key={a.id} style={{ '--c': a.color } as React.CSSProperties}><i aria-hidden="true" />{a.nombre}</li>
            ))}
          </ul>
        )}
        <TusComunidades comunidades={comunidades} />
        <form action="/salir" method="post">
          <button className={`${ui.boton} ${ui.suave} ${ui.bloque}`} type="submit">Salir</button>
        </form>
      </section>
    </>
  );
}

export default function PaginaInicio({ searchParams }: { searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={320} />}>
      <Saludo busqueda={searchParams} />
    </Suspense>
  );
}
