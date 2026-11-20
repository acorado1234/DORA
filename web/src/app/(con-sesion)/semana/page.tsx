/**
 * PÁGINA MI SEMANA: las ganas de la persona desde hoy (las que organiza y a las que dijo
 * "Yo también"), en dos grupos: "Se armó" (cada una con "Guardar en mi calendario") y "Por armarse". Arriba, "¿Ya estás en casa?" y el
 * "¿Todo bien?" privado de los encuentros recientes y, si varias personas quieren repetir unas ganas suyas, la
 * propuesta de armarlas otra vez. Abajo, a quien ya hizo algo, la invitación discreta a instalar DORA. Nunca queda vacía.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BotonCalendario } from '@/componentes/eventos/BotonCalendario';
import { TarjetaEvento } from '@/componentes/eventos/PiezasEvento';
import { TodoBien } from '@/componentes/eventos/TodoBien';
import { InvitarAInstalar } from '@/componentes/instalable/InvitarAInstalar';
import { YaEnCasa } from '@/componentes/eventos/YaEnCasa';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';
import { pedirConfirmaciones } from '@/datos/avisos';
import { comunidadesPorIds, idsDeMisComunidades } from '@/datos/comunidades';
import { contarMisYoTambien, ganasParaRepetir, misGanas, pendientesDespuesDelEncuentro, vanJuntos, type Evento } from '@/datos/eventos';
import { lugaresActivos, obtenerLugar, type Lugar } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { textoVanJuntos } from '@/dominio/avisos';
import { puedeGuardarEnCalendario } from '@/dominio/calendario';
import { agruparMiSemana, cuandoEs, debeProponerRepetir, estaPublicada, textoPropuestaRepetir } from '@/dominio/eventos';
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

async function ParaRepetir({ perfilId }: { perfilId: string }) {
  const candidatas = (await ganasParaRepetir(perfilId)).filter((e) => debeProponerRepetir(e.quierenRepetir));
  if (candidatas.length === 0) return null;
  const comunidades = await comunidadesPorIds([...new Set(candidatas.map((e) => e.comunidadId).filter((id): id is string => !!id))]);
  const slugDe = new Map(comunidades.map((c) => [c.id, c.slug]));
  return (
    <section className={ui.tarjeta} aria-label="Para repetir">
      <h2 className={ui.titulo}>Para repetir</h2>
      {candidatas.map((e) => {
        const slug = e.comunidadId ? slugDe.get(e.comunidadId) : undefined;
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

/** Ya hay algo a qué volver: al menos un "Yo también" o una comunidad. */
async function yaHizoAlgo(perfilId: string): Promise<boolean> {
  const [yoTambien, comunidades] = await Promise.all([contarMisYoTambien(perfilId), idsDeMisComunidades(perfilId)]);
  return yoTambien > 0 || comunidades.size > 0;
}

async function Contenido() {
  const { perfil } = await exigirPerfil();
  await pedirConfirmaciones();
  const [eventos, hizoAlgo] = await Promise.all([misGanas(perfil.id), yaHizoAlgo(perfil.id)]);
  const instalar = <InvitarAInstalar yaHizoAlgo={hizoAlgo} />;
  const paraRepetir = <><TodoBienPendientes perfilId={perfil.id} /><ParaRepetir perfilId={perfil.id} /></>;
  const ahora = new Date();
  const { seArmo, porArmarse } = agruparMiSemana(eventos, ahora);
  const visibles = [...seArmo, ...porArmarse];

  if (visibles.length === 0) {
    return (
      <>
        {paraRepetir}
        <EstadoVacio titulo="Tu semana está libre" texto="Cuando tirés unas ganas o digás «Yo también», aparecen aquí."
          principal={{ texto: 'Tengo ganas de…', href: '/ganas/nueva' }} secundaria={{ texto: 'Ver Cerca', href: '/inicio' }} />
        {instalar}
      </>
    );
  }

  const ids = [...new Set(visibles.map((e) => e.comunidadId).filter((id): id is string => !!id))];
  const [lugares, comunidades, juntos] = await Promise.all([lugaresDe(visibles), comunidadesPorIds(ids), vanJuntos(visibles.map((e) => e.id))]);
  const nombres = new Map(comunidades.map((c) => [c.id, c.nombre]));
  return (
    <>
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
      <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 240 }} />}>
        <Contenido />
      </Suspense>
    </div>
  );
}
