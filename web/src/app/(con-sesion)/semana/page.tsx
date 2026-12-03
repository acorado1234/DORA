/**
 * PÁGINA MI SEMANA: las ganas de la persona desde hoy (las que organiza y a las que dijo
 * "Yo también"), en dos grupos: "Se armó" (cada una con "Guardar en mi calendario") y "Por armarse". Arriba de todo, "Ahora" (el encuentro que está por pasar, con Cómo llegar o Ya llegué; cerca del final, "¿Se quedan más?" con "Me quiero ir"). Luego, "¿Ya estás en casa?" y el
 * "¿Todo bien?" privado de los encuentros recientes, si varias personas quieren repetir unas ganas suyas, la
 * propuesta de armarlas otra vez y, en las comunidades donde ya llegó varias veces y nunca organizó, "¿Armás el próximo?". Al final, "Tus sellos" (uno por cada "Ya llegué") y, a quien ya hizo algo, la invitación discreta a instalar DORA. Nunca queda vacía.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Ahora } from '@/componentes/eventos/Ahora';
import { ArmarElProximo } from '@/componentes/eventos/ArmarElProximo';
import { BotonCalendario } from '@/componentes/eventos/BotonCalendario';
import { TarjetaEvento } from '@/componentes/eventos/PiezasEvento';
import { TodoBien } from '@/componentes/eventos/TodoBien';
import { TusSellos } from '@/componentes/eventos/TusSellos';
import { InvitarAInstalar } from '@/componentes/instalable/InvitarAInstalar';
import { YaEnCasa } from '@/componentes/eventos/YaEnCasa';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';
import { pedirConfirmaciones } from '@/datos/avisos';
import { candidatasParaArmarElProximo, comunidadesPorIds, idsDeMisComunidades, obtenerComunidadPorId, type Comunidad } from '@/datos/comunidades';
import { contarMisYoTambien, ganasParaRepetir, llegue, misGanas, pendientesDespuesDelEncuentro, vanJuntos, type Evento } from '@/datos/eventos';
import { direccionPublica } from '@/datos/direccion';
import { lugaresActivos, obtenerLugar, type Lugar } from '@/datos/lugares';
import { cuandoMeFuiTemprano } from '@/datos/salidas';
import { misSellos } from '@/datos/sellos';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { encuentroDeAhora } from '@/dominio/ahora';
import { textoVanJuntos } from '@/dominio/avisos';
import { puedeGuardarEnCalendario } from '@/dominio/calendario';
import { elegirParaArmarElProximo, type CandidataArmarElProximo } from '@/dominio/comunidades';
import { agruparMiSemana, cuandoEs, debeProponerRepetir, estaPublicada, textoPropuestaRepetir } from '@/dominio/eventos';
import { RUTA_FAMILIAS } from '@/dominio/familias';
import { enlaceParaContactoDeConfianza } from '@/dominio/llegadas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/eventos/eventos.module.css';

export const metadata: Metadata = { title: 'Mi semana' };

/** El catálogo trae los aprobados; un lugar en revisión (de quien organiza) se pide aparte. */
async function lugaresDe(eventos: Evento[]): Promise<Map<string, Lugar>> {
  const catalogo = new Map((await lugaresActivos()).map((l) => [l.id, l]));
  const faltan = [...new Set(eventos.map((e) => e.lugarId).filter((id): id is string => !!id && !catalogo.has(id)))];
  const extra = await Promise.all(faltan.map(obtenerLugar));
  for (const l of extra) if (l) catalogo.set(l.id, l);
  return catalogo;
}

/** "Guardar en mi calendario" en Mi semana: todas son suyas (apuntada u organiza); falta que ya se hayan armado y estén publicadas. */
function conCalendario(e: Evento, ahora: Date): boolean {
  return estaPublicada(e.revision) && puedeGuardarEnCalendario(e, true, ahora);
}

function Grupo({ titulo, eventos, lugares, comunidades, juntos, ahora }: {
  titulo: string; eventos: Evento[]; lugares: Map<string, Lugar>; comunidades: Map<string, string>; juntos: Map<string, string[]>; ahora: Date;
}) {
  if (eventos.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-label={titulo}>
      <h2 className={ui.titulo}>{titulo}</h2>
      <div className={estilos.lista}>
        {eventos.map((e) => (
          <div key={e.id} className={estilos.punto}>
            <TarjetaEvento evento={e} lugar={e.lugarId ? lugares.get(e.lugarId) ?? null : null}
              cuando={cuandoEs(e.iniciaEn, ahora)} comunidad={e.comunidadId ? comunidades.get(e.comunidadId) : undefined}
              extra={textoVanJuntos(juntos.get(e.id) ?? []) ?? undefined} />
            {conCalendario(e, ahora) && <BotonCalendario eventoId={e.id} conNota={false} />}
          </div>
        ))}
      </div>
    </section>
  );
}

function ParaRepetir({ candidatas, comunidades }: { candidatas: Evento[]; comunidades: Map<string, Comunidad> }) {
  if (candidatas.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-label="Para repetir">
      <h2 className={ui.titulo}>Para repetir</h2>
      {candidatas.map((e) => {
        const slug = e.comunidadId ? comunidades.get(e.comunidadId)?.slug : undefined;
        return slug ? (
          <div key={e.id} className={estilos.lista}>
            <p className={ui.nota}><b>{e.titulo}</b> · {textoPropuestaRepetir(e.iniciaEn)}</p>
            <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/comunidades/${slug}/eventos/nuevo?repetir=${e.id}`}>Armarlas otra vez</Link>
          </div>
        ) : null;
      })}
    </section>
  );
}

/** Pasar la batuta en Mi semana: "¿Armás el próximo?" en las comunidades donde toca (como mucho 2). */
function ParaArmar({ elegidas, comunidades }: { elegidas: CandidataArmarElProximo[]; comunidades: Map<string, Comunidad> }) {
  if (elegidas.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-label="Para armar">
      <h2 className={ui.titulo}>Para armar</h2>
      {elegidas.map((c) => {
        const comunidad = comunidades.get(c.comunidadId);
        return comunidad
          ? <ArmarElProximo key={c.comunidadId} eventoId={c.eventoId} comunidadId={c.comunidadId} slug={comunidad.slug} comunidad={comunidad.nombre} />
          : null;
      })}
    </section>
  );
}

/** Lo que DORA le propone volver a hacer: "Para repetir" (sus ganas) y, debajo, "Para armar" (sin repetir comunidad). */
async function Propuestas({ perfilId }: { perfilId: string }) {
  const [repetir, armar] = await Promise.all([ganasParaRepetir(perfilId), candidatasParaArmarElProximo(perfilId)]);
  const paraRepetir = repetir.filter((e) => debeProponerRepetir(e.quierenRepetir));
  const conParaRepetir = new Set(paraRepetir.map((e) => e.comunidadId).filter((id): id is string => !!id));
  const elegidas = elegirParaArmarElProximo(armar, conParaRepetir, new Date());
  const ids = [...new Set([...conParaRepetir, ...elegidas.map((c) => c.comunidadId)])];
  const comunidades = new Map((await comunidadesPorIds(ids)).map((c) => [c.id, c]));
  return (
    <>
      <ParaRepetir candidatas={paraRepetir} comunidades={comunidades} />
      <ParaArmar elegidas={elegidas} comunidades={comunidades} />
    </>
  );
}

/** Después de los encuentros en persona de los últimos días: primero "¿Ya estás en casa?", luego los "¿Todo bien?" sin contestar. */
async function TodoBienPendientes({ perfilId }: { perfilId: string }) {
  const { yaEnCasa, todoBien } = await pendientesDespuesDelEncuentro(perfilId);
  if (yaEnCasa.length + todoBien.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-label="Después del encuentro">
      {yaEnCasa.map((e) => <YaEnCasa key={e.id} eventoId={e.id} titulo={e.titulo} />)}
      {todoBien.map((e) => <TodoBien key={e.id} eventoId={e.id} titulo={e.titulo} respuesta={null} />)}
    </section>
  );
}

/** "Ahora": el encuentro armado que está por pasar, con su acción. Si ya marcó "Ya llegué", sale "Para empezar". */
async function AhoraDeMiSemana({ seArmo, lugares, perfilId, ahora }: { seArmo: Evento[]; lugares: Map<string, Lugar>; perfilId: string; ahora: Date }) {
  const deAhora = encuentroDeAhora(ahora, seArmo.filter((e) => estaPublicada(e.revision)));
  if (!deAhora || deAhora.momento === 'después') return null; // "¿Ya estás en casa?" entra con su pantalla (s21-3)
  const { encuentro, momento } = deAhora;
  const lugar = encuentro.lugarId ? lugares.get(encuentro.lugarId) ?? null : null;
  const yaLlego = momento === 'en la ventana' && await llegue(encuentro.id, perfilId) ? { interes: await interesDe(encuentro) } : null;
  const salir = momento === 'por cerrar' ? await paraSalir(encuentro, lugar, perfilId) : null;
  return <Ahora evento={encuentro} lugar={lugar} momento={momento} ahora={ahora} yaLlego={yaLlego} salir={salir} />;
}

/** Para "¿Se quedan más?": si ya avisó que se fue y el WhatsApp para su contacto de confianza (como en el encuentro). */
async function paraSalir(evento: Evento, lugar: Lugar | null, perfilId: string) {
  const [salida, familias] = await Promise.all([cuandoMeFuiTemprano(evento.id, perfilId), direccionPublica(RUTA_FAMILIAS)]);
  return { yaMeFui: salida !== null, enlaceContacto: enlaceParaContactoDeConfianza(evento, lugar, familias) };
}

/** El interés del encuentro (el área de su comunidad), para elegir la frase de "Para empezar". */
async function interesDe(evento: Evento): Promise<string | null> {
  return evento.comunidadId ? (await obtenerComunidadPorId(evento.comunidadId))?.area ?? null : null;
}

/** Ya hay algo a qué volver: al menos un "Yo también" o una comunidad. */
async function yaHizoAlgo(perfilId: string): Promise<boolean> {
  const [yoTambien, comunidades] = await Promise.all([contarMisYoTambien(perfilId), idsDeMisComunidades(perfilId)]);
  return yoTambien > 0 || comunidades.size > 0;
}

async function Contenido() {
  const { perfil } = await exigirPerfil();
  await pedirConfirmaciones();
  const [eventos, hizoAlgo, sellos] = await Promise.all([misGanas(perfil.id), yaHizoAlgo(perfil.id), misSellos(perfil.id)]);
  const instalar = <><TusSellos sellos={sellos} /><InvitarAInstalar yaHizoAlgo={hizoAlgo} /></>;
  const paraRepetir = <><TodoBienPendientes perfilId={perfil.id} /><Propuestas perfilId={perfil.id} /></>;
  const ahora = new Date();
  const { seArmo, porArmarse } = agruparMiSemana(eventos, ahora);
  const visibles = [...seArmo, ...porArmarse];

  if (visibles.length === 0) {
    return (
      <>
        {paraRepetir}
        <EstadoVacio titulo="Tu semana está libre" texto="Cuando tirés unas ganas o digás «Yo también», aparecen aquí."
          accion={{ texto: 'Tengo ganas de…', href: '/ganas/nueva' }} />
        {instalar}
      </>
    );
  }

  const ids = [...new Set(visibles.map((e) => e.comunidadId).filter((id): id is string => !!id))];
  const [lugares, comunidades, juntos] = await Promise.all([lugaresDe(visibles), comunidadesPorIds(ids), vanJuntos(visibles.map((e) => e.id))]);
  const nombres = new Map(comunidades.map((c) => [c.id, c.nombre]));
  return (
    <>
      <AhoraDeMiSemana seArmo={seArmo} lugares={lugares} perfilId={perfil.id} ahora={ahora} />
      {paraRepetir}
      <Grupo titulo="Se armó" eventos={seArmo} lugares={lugares} comunidades={nombres} juntos={juntos} ahora={ahora} />
      <Grupo titulo="Por armarse" eventos={porArmarse} lugares={lugares} comunidades={nombres} juntos={juntos} ahora={ahora} />
      {instalar}
    </>
  );
}

export default function PaginaMiSemana() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <div className={ui.columna}>
      <h1 className={ui.titulo} style={{ fontSize: 22 }}>Mi semana</h1>
      <Suspense fallback={<Esqueleto alto={240} />}>
        <Contenido />
      </Suspense>
    </div>
  );
}
