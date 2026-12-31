/**
 * PÁGINA MI SEMANA: las ganas de la persona desde hoy (las que organiza y a las que dijo
 * "Yo también"), en dos grupos (cada una en la tarjeta encendida con la luz de su interés, diseño "Noche viva"): "Se armó" (cada una con "Guardar en mi calendario") y "Por armarse". Arriba de todo, "Ahora" (AhoraDeHoy, la misma de Inicio: el encuentro que está por pasar, con Cómo llegar, Voy en camino o Ya llegué; cerca del final, "¿Se quedan más?" con "Me quiero ir"; después, "¿Ya estás en casa?"). Debajo de los grupos, desde el 2.º "Yo también", "Todo en tu calendario" (s39-2). Luego, a quien ya fue una vez y no está apuntado a nada, "Tu segunda vez" (s78-2, hasta 3 ganas donde van personas con las que coincidió, en cifras, con "Yo también" y la X), "¿Ya estás en casa?" y el
 * "¿Todo bien?" privado de los encuentros recientes, "Se repite el jueves: ¿vas?" (ganas semanales que vienen de unas a las que llegó, con "Voy"), si varias personas quieren repetir unas ganas suyas, la
 * propuesta de armarlas otra vez y, en las comunidades donde ya llegó varias veces y nunca organizó, "¿Armás el próximo?". Al final, "Tus sellos" (uno por cada "Ya llegué"), con 0 salidas la tarjeta suave "Subí lo que ya hiciste" y, a quien ya hizo algo, la invitación discreta a instalar DORA. Nunca queda vacía.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AhoraDeHoy, deAhoraEntre } from '@/componentes/eventos/AhoraDeHoy';
import { ArmarElProximo } from '@/componentes/eventos/ArmarElProximo';
import { BotonCalendario } from '@/componentes/eventos/BotonCalendario';
import { TarjetaEvento } from '@/componentes/eventos/PiezasEvento';
import { SeRepite } from '@/componentes/eventos/SeRepite';
import { TodoBien } from '@/componentes/eventos/TodoBien';
import { TodoEnCalendario } from '@/componentes/eventos/TodoEnCalendario';
import { TusSellos } from '@/componentes/eventos/TusSellos';
import { InvitarASubirSalidas } from '@/componentes/perfil/InvitarASubirSalidas';
import { InvitarAInstalar } from '@/componentes/instalable/InvitarAInstalar';
import { TuSegundaVez } from '@/componentes/semana/TuSegundaVez';
import { YaEnCasa } from '@/componentes/eventos/YaEnCasa';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';
import { pedirConfirmaciones } from '@/datos/avisos';
import { miClaveCalendario } from '@/datos/calendario';
import { candidatasParaArmarElProximo, comunidadesPorIds, idsDeMisComunidades, type Comunidad } from '@/datos/comunidades';
import { contarMisYoTambien, ganasParaRepetir, misGanas, pendientesDespuesDelEncuentro, seRepitenDeMisLlegadas, vanJuntos, type Evento } from '@/datos/eventos';
import { salidasDe } from '@/datos/mis-salidas';
import { lugaresDeEventos, type Lugar } from '@/datos/lugares';
import { misSellos } from '@/datos/sellos';
import { exigirPerfil } from '@/datos/sesion';
import { direccionPublica } from '@/datos/direccion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { textoVanJuntos } from '@/dominio/avisos';
import { enlaceWebcal, mostrarTodoEnCalendario, puedeGuardarEnCalendario } from '@/dominio/calendario';
import { elegirParaArmarElProximo, type CandidataArmarElProximo } from '@/dominio/comunidades';
import { seRepitenParaMi } from '@/dominio/ritmo';
import { agruparMiSemana, cuandoEs, debeProponerRepetir, estaPublicada, textoPropuestaRepetir } from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/eventos/eventos.module.css';

export const metadata: Metadata = { title: 'Mi semana' };

/** "Guardar en mi calendario" en Mi semana: todas son suyas (apuntada u organiza); falta que ya se hayan armado y estén publicadas. */
function conCalendario(e: Evento, ahora: Date): boolean {
  return estaPublicada(e.revision) && puedeGuardarEnCalendario(e, true, ahora);
}

/** Cada encuentro en la tarjeta encendida con la luz del interés de su comunidad ("Noche viva"). */
function Grupo({ titulo, eventos, lugares, comunidades, juntos, ahora }: {
  titulo: string; eventos: Evento[]; lugares: Map<string, Lugar>; comunidades: Map<string, Comunidad>; juntos: Map<string, string[]>; ahora: Date;
}) {
  if (eventos.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-label={titulo}>
      <h2 className={ui.titulo}>{titulo}</h2>
      <div className={estilos.lista}>
        {eventos.map((e) => {
          const comunidad = e.comunidadId ? comunidades.get(e.comunidadId) : undefined;
          return (
            <div key={e.id} className={estilos.punto}>
              <TarjetaEvento evento={e} lugar={e.lugarId ? lugares.get(e.lugarId) ?? null : null}
                cuando={cuandoEs(e.iniciaEn, ahora)} comunidad={comunidad?.nombre} area={comunidad?.area ?? null}
                extra={textoVanJuntos(juntos.get(e.id) ?? []) ?? undefined} />
              {conCalendario(e, ahora) && <BotonCalendario eventoId={e.id} conNota={false} />}
            </div>
          );
        })}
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

/** "Se repite el jueves: ¿vas?": las ganas semanales que vienen de unas a las que llegó y donde aún no está. */
async function SeRepitenParaMi({ perfilId, yaEstoy, ahora }: { perfilId: string; yaEstoy: Set<string>; ahora: Date }) {
  const ganas = seRepitenParaMi(await seRepitenDeMisLlegadas(perfilId), perfilId, yaEstoy, ahora);
  return <SeRepite ganas={ganas} ahora={ahora} />;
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

/**
 * Después de los encuentros en persona de los últimos días: primero "¿Ya estás en casa?", luego los "¿Todo bien?" sin contestar.
 * `enAhora`: el encuentro cuyo "¿Ya estás en casa?" ya sale en la tarjeta "Ahora", para no preguntarlo dos veces.
 */
async function TodoBienPendientes({ perfilId, enAhora }: { perfilId: string; enAhora?: string }) {
  const pendientes = await pendientesDespuesDelEncuentro(perfilId);
  const [yaEnCasa, todoBien] = [pendientes.yaEnCasa.filter((e) => e.id !== enAhora), pendientes.todoBien];
  if (yaEnCasa.length + todoBien.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-label="Después del encuentro">
      {yaEnCasa.map((e) => <YaEnCasa key={e.id} eventoId={e.id} titulo={e.titulo} />)}
      {todoBien.map((e) => <TodoBien key={e.id} eventoId={e.id} titulo={e.titulo} respuesta={null} />)}
    </section>
  );
}

/** Cuántos "Yo también" lleva y si ya hay algo a qué volver (al menos un "Yo también" o una comunidad). */
async function loQueYaHizo(perfilId: string): Promise<{ yoTambien: number; hizoAlgo: boolean }> {
  const [yoTambien, comunidades] = await Promise.all([contarMisYoTambien(perfilId), idsDeMisComunidades(perfilId)]);
  return { yoTambien, hizoAlgo: yoTambien > 0 || comunidades.size > 0 };
}

/** "Todo en tu calendario": el enlace webcal:// con su clave privada. Todo perfil es 18+ (se confirma al crearlo). */
async function RenglonCalendario({ yoTambien }: { yoTambien: number }) {
  if (!mostrarTodoEnCalendario({ yoTambien, esAdulta: true })) return null;
  const enlace = enlaceWebcal(await direccionPublica(`/calendario/${await miClaveCalendario()}.ics`));
  return <TodoEnCalendario enlace={enlace} />;
}

async function Contenido() {
  const { perfil } = await exigirPerfil();
  await pedirConfirmaciones();
  const [eventos, { yoTambien, hizoAlgo }, sellos, salidas] = await Promise.all([
    misGanas(perfil.id), loQueYaHizo(perfil.id), misSellos(perfil.id), salidasDe(perfil.id, 1),
  ]);
  const instalar = (
    <>
      <RenglonCalendario yoTambien={yoTambien} />
      <TusSellos sellos={sellos} />
      <InvitarASubirSalidas perfilId={perfil.id} salidas={salidas.salidas.length} />
      <InvitarAInstalar yaHizoAlgo={hizoAlgo} />
    </>
  );
  const ahora = new Date();
  const { seArmo, porArmarse } = agruparMiSemana(eventos, ahora);
  const visibles = [...seArmo, ...porArmarse];
  // Con la semana vacía no hay tarjeta "Ahora": su "¿Ya estás en casa?" queda abajo, como siempre.
  const deAhora = visibles.length > 0 ? deAhoraEntre(eventos, ahora) : null;
  const enAhora = deAhora?.momento === 'después' ? deAhora.encuentro.id : undefined;
  const paraRepetir = (
    <>
      <TodoBienPendientes perfilId={perfil.id} enAhora={enAhora} />
      <TuSegundaVez perfilId={perfil.id} ahora={ahora} />
      <SeRepitenParaMi perfilId={perfil.id} yaEstoy={new Set(eventos.map((e) => e.id))} ahora={ahora} />
      <Propuestas perfilId={perfil.id} />
    </>
  );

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
  const [lugares, comunidades, juntos] = await Promise.all([lugaresDeEventos(eventos), comunidadesPorIds(ids), vanJuntos(visibles.map((e) => e.id))]);
  const porId = new Map(comunidades.map((c) => [c.id, c]));
  return (
    <>
      <AhoraDeHoy ganas={eventos} lugares={lugares} perfilId={perfil.id} ahora={ahora} />
      {paraRepetir}
      <Grupo titulo="Se armó" eventos={seArmo} lugares={lugares} comunidades={porId} juntos={juntos} ahora={ahora} />
      <Grupo titulo="Por armarse" eventos={porArmarse} lugares={lugares} comunidades={porId} juntos={juntos} ahora={ahora} />
      {instalar}
    </>
  );
}

export default function PaginaMiSemana() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <div className={ui.columna}>
      <h1 className={ui.tituloGrande}>Mi semana</h1>
      <Suspense fallback={<Esqueleto alto={240} />}>
        <Contenido />
      </Suspense>
    </div>
  );
}
