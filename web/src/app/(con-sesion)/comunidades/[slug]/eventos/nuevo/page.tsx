/**
 * PÁGINA NUEVO ENCUENTRO: armar un evento desde una comunidad que ya nació.
 * Si es el primer presencial de quien organiza, el formulario pide por qué y para quién.
 * Con ?repetir=<id> (unas ganas tuyas de esta comunidad), arranca lleno para armarlas otra vez,
 * y al publicarlas les avisa a quienes dijeron "Yo también" en las anteriores.
 * Con ?armar=<id> (unas ganas de esta comunidad a las que llegaste), arranca lleno para armar el próximo vos
 * (pasar la batuta): mismas ganas, lugar y hora, +7 días. Lo nuevo pasa por las mismas reglas (y revisión si es tu primer presencial).
 * Con ?idea=<id> ("Ideas para esta semana"), arranca con el título, día y hora de la idea; el lugar lo elegís vos.
 * Con ?hueco=<id> ("Hay mesa" → "Lo armo"), arranca con el lugar, día, hora y cupo de la mesa; el qué lo escribís vos.
 * Al publicar, la mesa queda tomada por estas ganas. Si otras ganas ya la tomaron, lleva a esas (sumarse, no duplicar).
 * Con ?otra=<id> ("Se llenó. Armá otra igual" en unas ganas llenas de esta comunidad), arranca con lo mismo, el mismo día
 * y a la misma hora: la segunda mesa. Son unas ganas nuevas, con su propio mínimo, lugar del catálogo y revisión.
 * Con ?inspirada=<id> ("Ganas de otros lugares" → "Armalas aquí"), arranca solo con el título, la modalidad y la duración
 * de esas ganas (prellenadoDeGanas): ni lugar, ni fecha, ni descripción. El lugar lo elegís vos, del catálogo.
 * Con ?votacion=<id> ("¿Qué día les queda?" cerrada → "Armarlas", solo quien la propuso), arranca con el título y el día
 * ganador; solo falta el lugar. Al publicar, las ganas quedan atadas a la votación y se avisa a quienes votaron ese día.
 * Si tu zona tiene horas de DORA, el paso de fecha las ofrece como botones con su próxima fecha (y "Otra hora").
 * Sin nada lleno, en una comunidad abierta y con 18+, ofrece "¿No sabés el día? Preguntá" (va a ./que-dia).
 * Con ?ritmo=<id> ("Todos los jueves" → "Sí, armalo"), arranca con el borrador de la semana: lo mismo que repetir, en la
 * próxima fecha del ritmo; si el lugar salió del catálogo, va sin lugar. Al publicar, el ritmo pasa a las ganas nuevas.
 * Sin nada lleno, en una comunidad abierta y con 18+, también ofrece "¿Reencuentro de promo?" (dominio/reencuentro-de-promo.ts).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { FormularioEvento } from '@/componentes/formularios/FormularioEvento';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { obtenerComunidad } from '@/datos/comunidades';
import { obtenerHueco } from '@/datos/huecos';
import { llegue, obtenerEvento, tienePresencialAprobado } from '@/datos/eventos';
import { horasDoraDeZona } from '@/datos/horas-dora';
import { lugaresActivos } from '@/datos/lugares';
import { leerMiZona } from '@/datos/perfiles';
import { votacionDe } from '@/datos/que-dia';
import { ritmoDe } from '@/datos/ritmo';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { nacio } from '@/dominio/comunidades';
import { borradorDeOtraMesa, comoLlenarDesde, copiarGanasParaRepetir, puedeArmarOtraIgual } from '@/dominio/eventos';
import { llenarDesdeHueco, queHacerConElHueco } from '@/dominio/huecos';
import { esIdValido } from '@/dominio/ids';
import { botonesDeHorasDora } from '@/dominio/horas-dora';
import { buscarIdea, llenarDesdeIdea } from '@/dominio/ideas';
import { prellenadoDeGanas } from '@/dominio/para-vos';
import { llenarDesdeVotacion } from '@/dominio/que-dia';
import { puedeUsarPlantillaDePromo } from '@/dominio/reencuentro-de-promo';
import { borradorDelRitmo } from '@/dominio/ritmo';
import ui from '@/componentes/ui/ui.module.css';
import { NACE } from '@/dominio/catalogos';

export const metadata: Metadata = { title: 'Tengo ganas de…' };

type Busqueda = Promise<{ repetir?: string | string[]; armar?: string | string[]; idea?: string | string[]; hueco?: string | string[]; ritmo?: string | string[]; otra?: string | string[]; inspirada?: string | string[]; votacion?: string | string[] }>;

const idDeLaBusqueda = (valor: string | string[] | undefined) => (typeof valor === 'string' && esIdValido(valor) ? valor : null);

async function Contenido({ params, busqueda }: { params: Promise<{ slug: string }>; busqueda: Busqueda }) {
  const { slug } = await params;
  const { repetir, armar, idea: pedida, hueco: huecoPedido, ritmo, otra, inspirada, votacion: votacionPedida } = await busqueda;
  const { perfil } = await exigirPerfil();
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) notFound();

  if (!nacio(comunidad)) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Primero tiene que nacer</p>
        <p className={ui.nota}>Las ganas se abren cuando la comunidad llega a {NACE}. Invitá a quienes faltan.</p>
        <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/comunidades/${slug}`}>Volver a la comunidad</Link>
      </div>
    );
  }

  const idDelRitmo = idDeLaBusqueda(ritmo);
  const idAnterior = idDelRitmo ?? idDeLaBusqueda(repetir) ?? idDeLaBusqueda(armar);
  const idHueco = idDeLaBusqueda(huecoPedido);
  const idLlenas = idAnterior ? null : idDeLaBusqueda(otra);
  const idInspirada = idAnterior || idHueco || idLlenas ? null : idDeLaBusqueda(inspirada);
  const idVotacion = idAnterior || idHueco || idLlenas || idInspirada ? null : idDeLaBusqueda(votacionPedida);
  const [lugares, aprobado, horasDeTuZona, anterior, llego, mesa, ritmoAnterior, llenas, deOtroLugar, votacion] = await Promise.all([
    lugaresActivos(), tienePresencialAprobado(perfil.id), leerMiZona(perfil.id).then(horasDoraDeZona),
    idAnterior ? obtenerEvento(idAnterior) : Promise.resolve(null),
    idAnterior ? llegue(idAnterior, perfil.id) : Promise.resolve(false),
    idHueco ? obtenerHueco(idHueco) : Promise.resolve(null),
    idDelRitmo ? ritmoDe(idDelRitmo) : Promise.resolve(null),
    idLlenas ? obtenerEvento(idLlenas) : Promise.resolve(null),
    idInspirada ? obtenerEvento(idInspirada) : Promise.resolve(null),
    idVotacion ? votacionDe(comunidad.id, idVotacion) : Promise.resolve(null),
  ]);
  const conMesa = mesa ? queHacerConElHueco(mesa) : null;
  if (conMesa?.tipo === 'sumarse') redirect(`/eventos/${conMesa.eventoId}`);
  const como = anterior ? comoLlenarDesde(anterior, { perfilId: perfil.id, comunidadId: comunidad.id, llego }) : null;
  const idea = typeof pedida === 'string' ? buscarIdea(pedida) : undefined;
  // Todos los jueves: el borrador de la semana (próxima fecha del ritmo, contando las saltadas).
  const delRitmo = anterior && como === 'repetir' && ritmoAnterior?.estado === 'semanal'
    ? borradorDelRitmo(anterior, new Set(lugares.map((l) => l.id)), new Date(), ritmoAnterior.saltadas).datos : null;
  // La segunda mesa: solo desde unas ganas llenas de esta comunidad a las que no vas (lo vuelve a revisar la regla).
  const deLasLlenas = llenas && llenas.comunidadId === comunidad.id && puedeArmarOtraIgual(llenas, { voy: false, organizo: llenas.organizadorId === perfil.id })
    ? borradorDeOtraMesa(llenas, new Set(lugares.map((l) => l.id))) : null;
  // ¿Qué día les queda?: solo quien la propuso y con un día ganador a tiempo (si no, el formulario va vacío).
  const delDiaGanador = votacion ? llenarDesdeVotacion(votacion) ?? undefined : undefined;
  const inicial = delRitmo ?? deLasLlenas ?? (anterior && como ? copiarGanasParaRepetir(anterior) : mesa ? llenarDesdeHueco(mesa) : deOtroLugar ? prellenadoDeGanas(deOtroLugar) : delDiaGanador ?? (idea ? llenarDesdeIdea(idea) : undefined));
  return <FormularioEvento slug={slug} comunidad={comunidad.nombre} lugares={lugares} pideProposito={!aprobado} inicial={inicial} vieneDe={anterior && como === 'repetir' ? anterior.id : undefined} hueco={!anterior && mesa ? mesa.id : undefined}
    votacion={delDiaGanador && votacion ? votacion.id : undefined}
    preguntarDia={!inicial && comunidad.tipo === 'abierta' && perfil.esAdulto}
    plantillaDePromo={!inicial && puedeUsarPlantillaDePromo({ esAdulto: perfil.esAdulto, tipoDeComunidad: comunidad.tipo })}
    horasDora={botonesDeHorasDora(horasDeTuZona, new Date())} />;
}

export default function PaginaNuevoEncuentro({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={480} />}>
      <Contenido params={params} busqueda={searchParams} />
    </Suspense>
  );
}
