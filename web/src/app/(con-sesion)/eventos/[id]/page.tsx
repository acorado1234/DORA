/**
 * PÁGINA DE UN ENCUENTRO: cuándo y dónde (quien organiza edita el nombre y la descripción), si ya se hace, quién va, "Voy" / "Ya no voy",
 * "Con 8 llegan 5" (quien organiza ve a cuántas conviene apuntar, antes de que empiece), "¿Seguís yendo?" el día antes (quien organiza ve cuántos confirmaron), "Avisame cuando se arme" (quien va, s24-2), "Voy en camino" de 2 h antes a 1 h después (quien confirmó; quien organiza ve la lista), "Avisale al lugar" (quien organiza, ya armadas), "Cómo llegar" (Maps o Waze, para quien va), "Ya llegué" cerca de la hora (con quiénes ya están) y compartir por WhatsApp. El enlace de un virtual solo aparece cuando la base lo entrega
 * (a quien organiza y a inscritos, cuando llegó al mínimo). Si el punto o el enlace no cargaron, se dice (s61-2). Ya terminadas, "Recuerdos": las fotos, para quienes se apuntaron,
 * y "Compartir lo que fue" ("Fuimos 6…") para quien llegó, con el enlace al próximo encuentro; "Armar el próximo" (pasar la batuta)
 * a quien ya llegó varias veces y nunca organizó en esa comunidad; "Ya no se puede hacer" (cancelar, quien organiza o el equipo de DORA) y, ya canceladas, "Se canceló" con a dónde seguir; "Todos los jueves" (hacerlo cada semana) a quien organizó y le llegaron 3+.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { tocaConfirmarSumarme } from '@/dominio/acceso';
import { Suspense } from 'react';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { misSellos } from '@/datos/sellos';
import { numeroDeSello, textoLlegaste } from '@/dominio/sellos';
import { BotonVoy, BotonYaLlegue, BotonYaNoVoy } from '@/componentes/eventos/BotonesEvento';
import { EstadoDelEvento, portadaDeGanas, ProgresoEvento } from '@/componentes/eventos/PiezasEvento';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { datosParaInvitarAOrganizar, miCodigoDeComunidad, obtenerComunidadPorId, type Comunidad } from '@/datos/comunidades';
import { tocaInvitarAOrganizar } from '@/dominio/comunidades';
import { direccionPublica } from '@/datos/direccion';
import { CancelarComoAdmin, CancelarMisGanas } from '@/componentes/eventos/CancelarGanas';
import { SeCancelo } from '@/componentes/eventos/SeCancelo';
import { motivoDeCancelacion } from '@/datos/cancelaciones';
import { puedeCancelarGanas, puedeProbarOtroDia, textoSeCancelo } from '@/dominio/cancelar';
import { EditarGanas } from '@/componentes/eventos/EditarGanas';
import { EnlaceSinCargar, PuntoDeQuienOrganiza, PuntoSinCargar } from '@/componentes/eventos/PuntoYEnlace';
import { EditarHaceFalta, YoLoLlevo } from '@/componentes/eventos/HaceFalta';
import { haceFaltaDe } from '@/datos/hace-falta';
import { GanasNoDisponibles, ResultadoDeGanas, VistaPublicaDeGanas } from '@/componentes/eventos/VistaPublica';
import { Repetimos } from '@/componentes/eventos/Repetimos';
import { TodosLosJueves, type VistaDelRitmo } from '@/componentes/eventos/TodosLosJueves';
import { ritmoDe } from '@/datos/ritmo';
import { borradorDelRitmo, queMostrarDelRitmo, textoArmamos } from '@/dominio/ritmo';
import { ArmarElProximo } from '@/componentes/eventos/ArmarElProximo';
import { OtraMesa, type ParecidaAbierta } from '@/componentes/eventos/OtraMesa';
import { TodoBien } from '@/componentes/eventos/TodoBien';
import { YaEnCasa } from '@/componentes/eventos/YaEnCasa';
import { MiSena } from '@/componentes/eventos/MiSena';
import { BotonBienvenida } from '@/componentes/eventos/BotonBienvenida';
import { Recuerdos } from '@/componentes/eventos/Recuerdos';
import { CarasDePersonas } from '@/componentes/perfil/CarasDePersonas';
import { conFotos } from '@/datos/feed';
import { SeguisYendo } from '@/componentes/eventos/SeguisYendo';
import { AvisameCuandoSeArme } from '@/componentes/eventos/AvisameCuandoSeArme';
import { AvisaleAlLugar } from '@/componentes/eventos/AvisaleAlLugar';
import { ProbemosOtroLugar } from '@/componentes/eventos/ProbemosOtroLugar';
import { respuestaDelLugar } from '@/datos/lugar-responde';
import { lugaresAlternativos, textoDelLugar, tocaProbarOtroLugar } from '@/dominio/lugar-responde';
import { BotonCalendario } from '@/componentes/eventos/BotonCalendario';
import { ComoLlegar } from '@/componentes/eventos/ComoLlegar';
import { EnCamino } from '@/componentes/eventos/EnCamino';
import { MeQuieroIr } from '@/componentes/eventos/MeQuieroIr';
import { AvisarConfianza } from '@/componentes/eventos/AvisarConfianza';
import { AlguienQueBloqueaste } from '@/componentes/eventos/AlguienQueBloqueaste';
import { bloqueadasPorMiEntre } from '@/datos/bloqueos';
import { vaAlguienQueBloqueaste } from '@/dominio/bloqueos';
import { cuandoMeFuiTemprano } from '@/datos/salidas';
import { tengoSeguimientoVigente } from '@/datos/seguimientos';
import { puedeSalir } from '@/dominio/me-quiero-ir';
import { textoDeDuracion } from '@/dominio/duracion';
import { PREGUNTA_COSTO, textoDelCosto } from '@/dominio/costo';
import { miAvisoEnCamino, resumenEnCaminoDe } from '@/datos/en-camino';
import { conteoDeFilas, estaEnVentanaDeEnCamino, resumenEnCamino, listaParaQuienRecibe, puedeAvisarEnCamino } from '@/dominio/en-camino';
import { puedeVerComoLlegar } from '@/dominio/como-llegar';
import { leTocaElPunto, type QuienMira } from '@/dominio/punto-y-enlace';
import { lineaCuantosApuntar } from '@/dominio/cuantos-apuntar';
import { RUTA_FAMILIAS } from '@/dominio/familias';
import { textoMiProposito } from '@/dominio/momentos';
import { respuestaSeguisYendo, resumenConfirmaciones, sePuedeContestar, textoConfirmaciones, TEXTO_GRACIAS_POR_AVISAR } from '@/dominio/confirmaciones';
import { recuerdosDe } from '@/datos/recuerdos';
import { puedeGuardarEnCalendario } from '@/dominio/calendario';
import { destinoDeFuimos, puedeCompartirLoQueFue, puedeSubirRecuerdo, recuerdosQueQuedan, textoFuimos } from '@/dominio/recuerdos';
import {
  asistentesDe, bienvenidasDe, confirmacionesDe, contarRepetimos, enlaceDe, ganasDeLaComunidadSinMi, llegadasDe, llegue, miCodigoDeInvitacion, misGanas, miTodoBien, miVotoRepetir, obtenerEvento, primerasVeces,
  puntoDeEncuentro, quienInvita, senasDe, tienePresencialAprobado, type DatoLeido, type Evento, type ListaLeida, type Sena,
} from '@/datos/eventos';
import { lugaresActivos, obtenerLugar, soyAdmin, type Lugar } from '@/datos/lugares';
import { porQueEspera, TEXTOS_MIENTRAS_ESPERA } from '@/dominio/revision-por-reporte';
import { confianzaPublicaDeGanas, ganasParaCompartir, resultadoPublicoDeGanas, vistaPublicaDeGanas } from '@/datos/publico';
import { exigirPerfil, obtenerUsuario } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { dominioDe } from '@/dominio/enlaces';
import { BotonCompartir } from '@/componentes/compartir/BotonCompartir';
import {
  aceptaInscripciones, debeProponerRepetir, dondeEs, momentoDeGanas, ganasCerradasParaMi, ganasParecidas, puedeArmarOtraIgual, descripcionParaCompartir, diaDeFecha, estadoEvento, estaPublicada, puedeVotarRepetir, textoPropuestaRepetir, textoQuierenRepetir, faltanParaDespegar, fechaCorta, horaCorta, puedeAvisarAlLugar, textoAvisoLugar, tarjetaFaltanPocas, terminaEn, lugarLiberado, textoSeLiberoUnLugar, textoSiNoSeCompleta, textoCuantosVan, textoFaltanPersonas, textoTraeAAlguien,
} from '@/dominio/eventos';
import {
  estaCercaDeLaHora, estaEnVentanaDeLlegada, nombreConInicial, puedeDecirTodoBien, enlaceParaContactoDeConfianza, tocaPreguntarSiYaEnCasa, textoPrimeraVez, textoTeRecibe,
  textoYaEstanAqui,
} from '@/dominio/llegadas';
import com from '@/componentes/comunidades/comunidades.module.css';
import estilos from '@/componentes/eventos/eventos.module.css';
import { esIdValido } from '@/dominio/ids';
import { codigoInvitacionValido, enlaceConInvitacion, textoTeInvito } from '@/dominio/invitaciones';
import ui from '@/componentes/ui/ui.module.css';

/** Unas en persona no llevan enlace y un virtual no lleva punto de encuentro: no hay nada que leer. */
const NO_LLEVA: DatoLeido = { cargo: true, texto: null };

type Busqueda = Promise<{ de?: string | string[]; avisaste?: string | string[]; sumarme?: string | string[] }>;

/**
 * La tarjeta que sale al pegar el enlace en WhatsApp: solo lo de la vista pública
 * (qué, día, zona, cuánto falta y quién invita). Nunca el lugar exacto ni la hora.
 */
export async function generateMetadata({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Busqueda }): Promise<Metadata> {
  const { id } = await params;
  const { de } = await searchParams;
  const vista = esIdValido(id) ? await ganasParaCompartir(id, codigoInvitacionValido(de) ? de : null) : null;
  if (!vista) return { title: 'Encuentro' };
  const description = descripcionParaCompartir(vista);
  return {
    title: vista.titulo,
    description,
    openGraph: { title: `Tengo ganas de… ${vista.titulo}`, description, siteName: 'DORA', locale: 'es_GT', type: 'website' },
  };
}

/** El texto para WhatsApp: corto, con lo que falta y el enlace que trae de vuelta a DORA. Si es mi propósito del año, lo dice. */
function textoParaCompartir(e: Evento, lugar: Lugar | null, url: string, organizo: boolean): string {
  const proposito = textoMiProposito({ titulo: e.titulo, faltan: faltanParaDespegar(e), url, organizo }, new Date());
  if (proposito) return proposito;
  const meta = faltanParaDespegar(e) > 0 ? `Se arma con ${e.minimo}: ${textoFaltanPersonas(e.minimo, e.inscritos).toLowerCase()}.` : '¡Se armó!';
  return `${e.titulo} · ${fechaCorta(e.iniciaEn)} · ${dondeEs(e, lugar)}. ${meta} ¿Vas? ${url}`;
}

/** "Fuimos 6 a…": cuántos llegaron (nunca quiénes) y el enlace, con mi "Te invitó", al próximo encuentro o a la comunidad. */
async function textoDeLoQueFue(e: Evento, comunidad: Comunidad | null, lugar: Lugar | null, perfilId: string): Promise<string> {
  const [llegaron, mias] = await Promise.all([llegadasDe(e.id), comunidad ? misGanas(perfilId) : Promise.resolve([])]);
  const destino = destinoDeFuimos(e, comunidad?.slug ?? null, mias);
  const [direccion, codigo] = await Promise.all([
    direccionPublica(destino.ruta),
    destino.tipo === 'ganas' ? miCodigoDeInvitacion(destino.id) : comunidad ? miCodigoDeComunidad(comunidad.id) : Promise.resolve(null),
  ]);
  const url = enlaceConInvitacion(direccion, codigo);
  return textoFuimos({ cantidad: llegaron.length, que: e.titulo, lugar: lugar?.nombre ?? null, iniciaEn: e.iniciaEn, url });
}

/** Todos los jueves: qué ve quien organizó unas ganas ya pasadas (la base vuelve a revisar quién y cuándo). */
/** "Ya hay unas ganas así" antes de armar la segunda mesa: la parecida más cercana que todavía se arma en la comunidad. */
async function parecidaAbierta(e: Evento, comunidadId: string, perfilId: string): Promise<ParecidaAbierta | null> {
  const [parecida] = ganasParecidas(await ganasDeLaComunidadSinMi(comunidadId, perfilId), comunidadId, e.iniciaEn);
  return parecida ? { id: parecida.id, titulo: parecida.titulo, cuando: fechaCorta(parecida.iniciaEn) } : null;
}

async function vistaDelRitmo(e: Evento, slug: string): Promise<VistaDelRitmo | null> {
  const [ritmo, llegadas] = await Promise.all([ritmoDe(e.id), llegadasDe(e.id)]);
  const llegadasVerificadas = llegadas.filter((l) => l.verificada).length;
  const tipo = queMostrarDelRitmo(e, { organizo: true, llegadasVerificadas }, ritmo);
  if (tipo !== 'semanal') return tipo ? { tipo } : null;
  const catalogo = new Set((await lugaresActivos()).map((l) => l.id));
  const { fecha, elegirOtroLugar } = borradorDelRitmo(e, catalogo, new Date(), ritmo?.saltadas ?? 0);
  return { tipo, pregunta: textoArmamos(fecha), enlaceBorrador: `/comunidades/${slug}/eventos/nuevo?ritmo=${e.id}`, elegirOtroLugar };
}

/** Unas ganas canceladas: por qué, y a dónde sigue quien las organizaba o quien iba. */
async function LoQueSigueAlCancelar({ evento, comunidad, perfilId }: { evento: Evento; comunidad: Comunidad | null; perfilId: string }) {
  const organizo = evento.organizadorId === perfilId;
  const [motivo, parecida] = await Promise.all([
    motivoDeCancelacion(evento.id),
    comunidad && !organizo ? parecidaAbierta(evento, comunidad.id, perfilId) : Promise.resolve(null),
  ]);
  const otroDia = organizo && comunidad && puedeProbarOtroDia(motivo, comunidad.id) ? `/comunidades/${comunidad.slug}/eventos/nuevo?repetir=${evento.id}` : null;
  return <SeCancelo texto={textoSeCancelo(motivo)} otroDia={otroDia} parecida={parecida} />;
}

function IconoReloj() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
}
function IconoLugar() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></svg>;
}

/** Sin cuenta: vista previa (lo justo para decidir) y "Yo también" lleva a entrar y vuelve aquí. Si ya pasaron, si se armó o no. */
async function SinCuenta({ id, codigo }: { id: string; codigo: string | null }) {
  if (!esIdValido(id)) return <GanasNoDisponibles />;
  const [vista, confianza] = await Promise.all([vistaPublicaDeGanas(id, codigo), confianzaPublicaDeGanas(id)]);
  if (vista) return <VistaPublicaDeGanas eventoId={id} codigo={codigo} vista={vista} confianza={confianza} />;
  const resultado = await resultadoPublicoDeGanas(id);
  return resultado ? <ResultadoDeGanas resultado={resultado} /> : <GanasNoDisponibles />;
}

async function Detalle({ params, busqueda }: { params: Promise<{ id: string }>; busqueda: Busqueda }) {
  const { id } = await params;
  const { de, avisaste, sumarme } = await busqueda;
  const codigoQueTrae = codigoInvitacionValido(de) ? de : null;
  if (!(await obtenerUsuario())) return <SinCuenta id={id} codigo={codigoQueTrae} />;
  if (!esIdValido(id)) notFound();
  const { perfil } = await exigirPerfil();
  const evento = await obtenerEvento(id);
  if (!evento) return <GanasNoDisponibles />;

  const organizo = evento.organizadorId === perfil.id;
  const [asistentes, lugar, enlace, url, comunidad, punto, haceFalta, admin] = await Promise.all([
    asistentesDe(evento.id).then(conFotos),
    evento.lugarId ? obtenerLugar(evento.lugarId) : Promise.resolve(null),
    evento.modalidad === 'virtual' ? enlaceDe(evento.id) : Promise.resolve(NO_LLEVA),
    direccionPublica(`/eventos/${evento.id}`),
    evento.comunidadId ? obtenerComunidadPorId(evento.comunidadId) : Promise.resolve(null),
    evento.modalidad === 'presencial' ? puntoDeEncuentro(evento.id) : Promise.resolve(NO_LLEVA),
    haceFaltaDe(evento.id),
    organizo ? Promise.resolve(false) : soyAdmin(),
  ]);
  const yaTeniaAprobado = organizo && evento.revision === 'pendiente' && !evento.cancelado ? await tienePresencialAprobado(perfil.id) : false;
  const voy = asistentes.some((a) => a.perfilId === perfil.id);
  if (ganasCerradasParaMi(evento, voy, organizo || admin)) return <GanasNoDisponibles />;
  const quien: QuienMira = { voy, organizo, soyAdmin: admin };
  const publicado = estaPublicada(evento.revision);
  const sigueAbierta = !evento.cancelado && new Date() < terminaEn(evento);
  const puedoCancelar = puedeCancelarGanas(evento, { organizo, soyAdmin: admin });
  const puedeApuntarse = publicado && !voy && aceptaInscripciones(evento);
  // Volvió de entrar después de tocar "Yo también" sin cuenta: arriba, "Te estás sumando a…" con un solo botón.
  const confirmarSumarme = tocaConfirmarSumarme(sumarme, puedeApuntarse);
  // "Te invitó Ana": quien llega por un enlace con código ve quién ya está dentro.
  const teInvito = codigoQueTrae && !voy && publicado ? await quienInvita(codigoQueTrae, evento.id) : null;
  // Lo que comparto lleva mi código, para que se sepa que vienen por mí.
  const miCodigo = voy && publicado ? await miCodigoDeInvitacion(evento.id) : null;
  const urlParaCompartir = enlaceConInvitacion(url, miCodigo);
  const horaDeLlegar = publicado && voy && evento.modalidad === 'presencial' && !evento.cancelado && estaEnVentanaDeLlegada(evento.iniciaEn);
  const llegadas = horaDeLlegar ? await llegadasDe(evento.id) : [];
  const yaLlegue = llegadas.some((l) => l.perfilId === perfil.id);
  // "Tu sello": quien ya llegó ve "Llegaste. Sello n.º N" en vez del botón.
  const selloDeHoy = yaLlegue ? numeroDeSello(await misSellos(perfil.id), evento.id) : null;
  const faltanPocas = publicado ? tarjetaFaltanPocas(evento, voy) : null;
  // "Se liberó un lugar": ya se había armado y alguien dijo "No puedo" después de la decisión (nunca se dice quién).
  const liberado = publicado ? lugarLiberado(evento) : null;
  // Se llenó: a quien se quedó afuera, la segunda mesa (o sumarse a unas parecidas que ya se arman).
  const conOtraMesa = comunidad !== null && puedeArmarOtraIgual(evento, { voy, organizo });
  const parecida = conOtraMesa ? await parecidaAbierta(evento, comunidad.id, perfil.id) : null;
  // "Te recibe Luis": cerca de la hora, en ganas en persona.
  const cercaDeLaHora = publicado && evento.modalidad === 'presencial' && !evento.cancelado && (voy || organizo)
    && estaCercaDeLaHora(evento.iniciaEn, evento.duracionMin);
  const organizador = asistentes.find((a) => a.perfilId === evento.organizadorId);
  const nuevos = cercaDeLaHora && evento.comunidadId
    ? await primerasVeces(evento.id)
    : new Set<string>();
  const primeraVezDe = asistentes.filter((a) => nuevos.has(a.perfilId));
  // Señas: la mía siempre; las de las demás personas, solo cerca de la hora (lo decide la base).
  const conSena = voy && publicado && evento.modalidad === 'presencial' && !evento.cancelado && new Date() < terminaEn(evento);
  // "Avisar a alguien de confianza": el mismo WhatsApp sirve antes y en "Me quiero ir", con el enlace de "Seguí mi encuentro".
  const enlaceContacto = enlaceParaContactoDeConfianza(evento, lugar, new URL(RUTA_FAMILIAS, url).toString());
  const compartiendo = conSena && enlaceContacto !== null && await tengoSeguimientoVigente(evento.id, perfil.id);
  // "Me quiero ir": en persona, para quien está apuntada, de 30 min antes hasta que termina. La salida es privada.
  const conMeQuieroIr = publicado && puedeSalir(new Date(), evento, voy);
  // "Va a estar alguien que bloqueaste": privado para quien bloqueó; "Quiénes van" no cambia (regla de fuego).
  const inscritas = asistentes.map((a) => a.perfilId);
  const conAlguienBloqueado = conSena
    && vaAlguienQueBloqueaste({ modalidad: evento.modalidad, voy }, inscritas, await bloqueadasPorMiEntre(inscritas));
  // Si me fui temprano, a qué hora: de ahí arranca el "¿Ya estás en casa?".
  const salidaTemprana = publicado && voy && evento.modalidad === 'presencial' ? await cuandoMeFuiTemprano(evento.id, perfil.id) : null;
  const yaMeFui = conMeQuieroIr && salidaTemprana !== null;
  const senas: ListaLeida<Sena> = conSena ? await senasDe(evento.id) : { cargo: true, filas: [] };
  const miSena: DatoLeido = { cargo: senas.cargo, texto: senas.filas.find((x) => x.perfilId === perfil.id)?.texto ?? null };
  const senasDeOtros = cercaDeLaHora ? senas.filas.filter((x) => x.perfilId !== perfil.id) : [];
  // Para quien organiza: quiénes de "Primera vez" ya llegaron y a quiénes ya les dio la bienvenida.
  const [llegaronIds, bienvenidos] = cercaDeLaHora && organizo && primeraVezDe.length > 0
    ? await Promise.all([llegadasDe(evento.id).then((ls) => new Set(ls.map((l) => l.perfilId))), bienvenidasDe(evento.id)])
    : [new Set<string>(), new Set<string>()];
  const yaTermino = publicado && evento.modalidad === 'presencial' && new Date() >= terminaEn(evento);
  const [llegueYo, quierenRepetir] = yaTermino
    ? await Promise.all([voy ? llegue(evento.id, perfil.id) : Promise.resolve(false), organizo ? contarRepetimos(evento.id) : Promise.resolve(null)])
    : [false, null];
  const votoRepetir = yaTermino && puedeVotarRepetir(evento, llegueYo) ? await miVotoRepetir(evento.id) : undefined;
  const textoRepetir = quierenRepetir !== null ? textoQuierenRepetir(quierenRepetir) : null;
  // Pasar la batuta: a quien llegó y nunca organizó en esta comunidad (nunca en una institución).
  const invitarAOrganizar = yaTermino && llegueYo && !organizo && !evento.cancelado && comunidad !== null && comunidad.tipo !== 'institucion'
    && tocaInvitarAOrganizar({ ...(await datosParaInvitarAOrganizar(perfil.id, comunidad.id)), ahora: new Date() });
  const ritmo = yaTermino && organizo && comunidad ? await vistaDelRitmo(evento, comunidad.slug) : null;
  // "¿Todo bien?" privado: desde que empiezan hasta 7 días después (lo revisa también la base).
  const respuestaTodoBien = puedeDecirTodoBien(evento, voy || organizo) ? await miTodoBien(evento.id) : undefined;
  const preguntarSiYaEnCasa = respuestaTodoBien !== undefined
    && tocaPreguntarSiYaEnCasa(evento, new Date(), { llegue: llegueYo, yaContesto: respuestaTodoBien !== null, salioTempranoEn: salidaTemprana });
  const noSeArmo = publicado && voy && estadoEvento(evento) === 'apagado';
  // Recuerdos: ya terminadas, para quienes se apuntaron y quien organiza; nunca en una institución (sin rostros de menores).
  const esDeInstitucion = comunidad?.tipo === 'institucion';
  const loQueFue = puedeCompartirLoQueFue({ cancelado: evento.cancelado, esDeInstitucion }, llegueYo, yaTermino)
    ? await textoDeLoQueFue(evento, comunidad, lugar, perfil.id) : null;
  const conRecuerdos = yaTermino && !evento.cancelado && (voy || organizo) && !esDeInstitucion;
  const recuerdos = conRecuerdos ? await recuerdosDe(evento.id) : [];
  const misFotos = recuerdos.filter((r) => r.perfilId === perfil.id).length;
  const puedoSubirFoto = conRecuerdos && puedeSubirRecuerdo({ ...evento, esDeInstitucion }, llegueYo, misFotos);
  // "¿Seguís yendo?": el día antes, quien se apuntó contesta; quien organiza ve cuántos (sin nombres de quién no contestó).
  const conPregunta = publicado && (voy || organizo) && sePuedeContestar(evento, new Date());
  const confirmaciones = conPregunta ? await confirmacionesDe(evento.id) : [];
  const miRespuesta = voy ? respuestaSeguisYendo(confirmaciones.find((c) => c.perfilId === perfil.id) ?? null) : 'no_voy';
  const textoContador = conPregunta && organizo ? textoConfirmaciones(resumenConfirmaciones(confirmaciones)) : null;
  // "Con 8 llegan 5": quien organiza ve a cuántas conviene apuntar para que lleguen las que hacen falta (nunca baja el mínimo).
  const cuantosApuntar = publicado ? lineaCuantosApuntar(evento, organizo) : null;
  // "Avisale al lugar": ya armadas, quien organiza le pide al lugar que les guarde una mesa (solo cuántos, día, hora y lugar).
  // "El lugar responde" (s25-2): lo que respondió el lugar lo ven quien organiza y quienes van; ya respondido, no se vuelve a avisar.
  const delLugar = publicado && lugar && (voy || organizo) ? await respuestaDelLugar(evento.id) : null;
  const avisoAlLugar = publicado && lugar && !delLugar && puedeAvisarAlLugar(evento, organizo)
    ? textoAvisoLugar({ cantidad: evento.inscritos, iniciaEn: evento.iniciaEn, lugar: lugar.nombre }) : null;
  // Con "Hoy no podemos", a quien organiza: hasta 3 lugares públicos del catálogo en la misma zona. Nada se cancela.
  const otrosLugares = lugar && tocaProbarOtroLugar(delLugar, organizo)
    ? lugaresAlternativos(lugar.zona, await lugaresActivos().then((ls) => ls.map((l) => ({ ...l, activo: true }))), lugar.id) : [];
  // "Guardar en mi calendario": ya armadas, para quien va u organiza (el .ics nunca lleva seña ni nombres).
  const conCalendario = publicado && puedeGuardarEnCalendario(evento, voy || organizo);
  // "Cómo llegar": quien va abre el lugar del catálogo en Maps o Waze (solo el lugar público, nunca la seña ni el punto).
  const conComoLlegar = publicado && puedeVerComoLlegar(evento, lugar, voy || organizo);
  const yaEstan = textoYaEstanAqui(llegadas.filter((l) => l.perfilId !== perfil.id));
  // "Voy en camino": ya armadas, de 2 h antes a 1 h después; avisa quien confirmó, quien organiza ve la lista.
  const conEnCamino = publicado && evento.modalidad === 'presencial' && !evento.cancelado && (voy || organizo)
    && faltanParaDespegar(evento) === 0 && estaEnVentanaDeEnCamino(evento.iniciaEn, new Date());
  const [confirmacionesEnCamino, filasEnCamino, miEnCamino] = conEnCamino
    ? await Promise.all([conPregunta ? confirmaciones : voy ? confirmacionesDe(evento.id) : [], resumenEnCaminoDe(evento.id), voy ? miAvisoEnCamino(evento.id, perfil.id) : null])
    : [[], [], null];
  const confirmeYo = confirmacionesEnCamino.some((c) => c.perfilId === perfil.id && c.confirmadoEn !== null);
  const puedoAvisarEnCamino = conEnCamino && puedeAvisarEnCamino(evento, { apuntada: voy, confirmada: confirmeYo }, new Date());
  // "Noche viva": armándose o ya armadas, la portada se enciende con la luz del interés de su comunidad.
  const portada = portadaDeGanas(comunidad?.area ?? null, momentoDeGanas(estadoEvento(evento), publicado));

  return (
    <>
      <section className={portada.tarjeta} style={portada.estilo}>
        {teInvito && <p className={estilos.teInvito}>{textoTeInvito(teInvito)}</p>}
        {evento.cancelado && <LoQueSigueAlCancelar evento={evento} comunidad={comunidad} perfilId={perfil.id} />}
        <p className={estilos.cuando}>{textoDeDuracion(evento.duracionMin, evento.iniciaEn)}</p>
        <h1 className={portada.titulo}>{evento.titulo}</h1>
        <EstadoDelEvento evento={evento} />

        <div className={portada.datos}>
          <p className={estilos.dato}><IconoReloj /><span>De {horaCorta(evento.iniciaEn)} a {horaCorta(terminaEn(evento))}<small>{diaDeFecha(evento.iniciaEn)}</small></span></p>
          <p className={estilos.dato}>
            <IconoLugar />
            <span>
              {dondeEs(evento, lugar)}
              {lugar && <small>{lugar.direccion}{evento.detalleLugar ? ` · ${evento.detalleLugar}` : ''}{lugar.seConsume ? ' · aquí se consume algo' : ''}</small>}
              {punto.texto && <small className={estilos.puntoVisible}>Punto de encuentro: {punto.texto}</small>}
              {!punto.texto && !leTocaElPunto(evento, quien) && publicado && !evento.cancelado && evento.modalidad === 'presencial' && <small>El punto de encuentro se ve al sumarte.</small>}
              {enlace.texto && !evento.cancelado && <small><a href={enlace.texto} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--acento)' }}>Entrar a la reunión ({dominioDe(enlace.texto)})</a></small>}
            </span>
          </p>
        </div>
        <PuntoSinCargar evento={evento} quien={quien} punto={punto} />
        <EnlaceSinCargar evento={evento} quien={quien} enlace={enlace} />

        {textoDelCosto(evento.costo) && <p className={ui.nota}>{PREGUNTA_COSTO}: {textoDelCosto(evento.costo)}</p>}
        {evento.descripcion && <p className={estilos.descripcion}>{evento.descripcion}</p>}

        {organizo && sigueAbierta && (
          <EditarGanas eventoId={evento.id} titulo={evento.titulo} descripcion={evento.descripcion}
            revisada={evento.modalidad === 'presencial' && evento.revision === 'aprobada'} />
        )}
        <PuntoDeQuienOrganiza evento={evento} quien={quien} punto={punto} />
        {organizo && sigueAbierta && <EditarHaceFalta eventoId={evento.id} actual={haceFalta?.cosa ?? null} />}
        {voy && publicado && sigueAbierta && <AvisameCuandoSeArme />}
        {voy && sigueAbierta && haceFalta && <YoLoLlevo eventoId={evento.id} haceFalta={haceFalta} miId={perfil.id} />}
        {conComoLlegar && lugar && <ComoLlegar lugar={lugar} />}
        {conSena && <MiSena eventoId={evento.id} actual={miSena} />}
        {conCalendario && <BotonCalendario eventoId={evento.id} />}
        {conSena && enlaceContacto && (
          <div className={estilos.punto}>
            <AvisarConfianza eventoId={evento.id} enlace={enlaceContacto} compartiendo={compartiendo} etiqueta="Avisar a alguien de confianza" />
            <p className={ui.nota}>Le mandás por WhatsApp adónde vas, a qué hora termina y un enlace para ver si ya llegaste. DORA no guarda el contacto ni el mensaje.</p>
          </div>
        )}

        {organizo && !evento.cancelado && evento.revision === 'pendiente' && (
          <p className={estilos.aviso}>{TEXTOS_MIENTRAS_ESPERA[porQueEspera(lugar?.estado === 'en_revision', yaTeniaAprobado)]}</p>
        )}
        {organizo && evento.revision === 'rechazada' && (
          <p className={estilos.aviso}>{lugar?.estado === 'rechazado'
            ? 'Ese lugar no se aprobó para DORA. Podés tirar tus ganas otra vez en otro lugar público.'
            : 'Este encuentro no se publicó. Si tenés dudas, escribinos desde tu perfil.'}</p>
        )}

        {confirmarSumarme && (
          <div className={`${estilos.aviso} ${estilos.avisoConAcciones}`} role="status">
            <p><b>Te estás sumando a {evento.titulo}</b></p>
            <BotonVoy eventoId={evento.id} codigoInvitacion={teInvito ? codigoQueTrae : null} contador={{ minimo: evento.minimo, van: evento.inscritos }} texto="Sí, me sumo" />
          </div>
        )}
        {liberado && (
          <p className={estilos.aviso} role="status"><b>{textoSeLiberoUnLugar(liberado.faltan)}.</b> {textoSiNoSeCompleta(liberado.hasta)}</p>
        )}
        {publicado && !evento.cancelado && <ProgresoEvento evento={evento} fina={portada.encendida} />}
        {cuantosApuntar && (
          <div className={estilos.cuantosApuntar}>
            <p>{cuantosApuntar.texto}</p>
            {cuantosApuntar.nota && <p className={ui.nota}>{cuantosApuntar.nota}</p>}
          </div>
        )}

        {avisaste === '1' && !voy && <p className={estilos.aviso}>{TEXTO_GRACIAS_POR_AVISAR}</p>}
        {conPregunta && miRespuesta !== 'no_voy' && <SeguisYendo eventoId={evento.id} respuesta={miRespuesta} />}
        {textoContador && <p className={estilos.quierenRepetir}>{textoContador}</p>}
        {avisoAlLugar && <AvisaleAlLugar eventoId={evento.id} texto={avisoAlLugar} />}
        {delLugar && <p className={estilos.aviso} role="status">{textoDelLugar(delLugar)}</p>}
        {tocaProbarOtroLugar(delLugar, organizo) && <ProbemosOtroLugar lugares={otrosLugares} />}

        {faltanPocas && (
          <div className={estilos.traeAAlguien}>
            <p><b>{liberado ? 'Se liberó un lugar.' : faltanPocas === 1 ? 'Falta 1 para armarla.' : `Faltan ${faltanPocas} para armarla.`}</b> Traé a alguien.</p>
            <BotonCompartir className={`${ui.boton} ${ui.primario} ${ui.bloque}`}
              texto={textoTraeAAlguien({ titulo: evento.titulo, iniciaEn: evento.iniciaEn, zona: lugar?.zona ?? null, faltan: faltanPocas, url: urlParaCompartir })}>
              Invitar
            </BotonCompartir>
          </div>
        )}
        {votoRepetir !== undefined && <Repetimos eventoId={evento.id} voto={votoRepetir} />}
        {ritmo && <TodosLosJueves eventoId={evento.id} vista={ritmo} />}
        {invitarAOrganizar && comunidad && <ArmarElProximo eventoId={evento.id} comunidadId={comunidad.id} slug={comunidad.slug} />}
        {loQueFue && (
          <div className={estilos.traeAAlguien} role="group" aria-label="Lo que fue">
            <p><b>¿Contás cómo estuvo?</b> Sale cuántos fueron y el enlace al próximo, sin nombres ni fotos.</p>
            <BotonCompartir className={`${ui.boton} ${ui.primario} ${ui.bloque}`} texto={loQueFue}>
              Compartir lo que fue
            </BotonCompartir>
          </div>
        )}
        {preguntarSiYaEnCasa && <YaEnCasa eventoId={evento.id} titulo={evento.titulo} />}
        {respuestaTodoBien !== undefined && !preguntarSiYaEnCasa && <TodoBien eventoId={evento.id} respuesta={respuestaTodoBien} />}
        {textoRepetir && <p className={estilos.quierenRepetir}>{textoRepetir}</p>}
        {comunidad && debeProponerRepetir(quierenRepetir) && (
          <div className={estilos.traeAAlguien}>
            <p><b>{textoPropuestaRepetir(evento.iniciaEn)}</b></p>
            <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}/eventos/nuevo?repetir=${evento.id}`}>
              Armarlas otra vez
            </Link>
          </div>
        )}

        {noSeArmo && (
          <p className={estilos.aviso}>No llegaron a {evento.minimo} esta vez. Se pueden tirar otra vez desde la comunidad, con más tiempo para sumar gente.</p>
        )}
        {noSeArmo && organizo && comunidad && (
          <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}/eventos/nuevo?repetir=${evento.id}`}>
            Probemos otro día
          </Link>
        )}

        {cercaDeLaHora && !organizo && organizador && (
          <div className={estilos.teRecibe}>
            <p><b>{textoTeRecibe(organizador.nombre)}</b></p>
            {nuevos.has(perfil.id) && <p className={ui.nota}>{textoPrimeraVez(organizador.nombre)}</p>}
          </div>
        )}
        {cercaDeLaHora && organizo && primeraVezDe.length > 0 && (
          <div className={estilos.teRecibe}>
            <p><b>Primera vez</b></p>
            <ul className={estilos.primeraVez} aria-label="Primera vez">
              {primeraVezDe.map((a) => (
                <li key={a.perfilId}>
                  <span>{nombreConInicial(a.nombre)}</span>
                  {bienvenidos.has(a.perfilId)
                    ? <span className={estilos.yaBienvenido}>✓ Bienvenida</span>
                    : llegaronIds.has(a.perfilId) && <BotonBienvenida eventoId={evento.id} perfilId={a.perfilId} nombre={nombreConInicial(a.nombre)} />}
                </li>
              ))}
            </ul>
            <p className={ui.nota}>Vienen por primera vez a esta comunidad. Cuando lleguen, dales la bienvenida: así quedan como parte.</p>
          </div>
        )}

        {senasDeOtros.length > 0 && (
          <div className={estilos.teRecibe}>
            <p><b>Para encontrarse</b></p>
            <ul className={estilos.senas} aria-label="Señas">
              {senasDeOtros.map((x) => <li key={x.perfilId}><b>{nombreConInicial(x.nombre)}</b> · {x.texto}</li>)}
            </ul>
          </div>
        )}

        {conEnCamino && (
          <EnCamino eventoId={evento.id} puedeAvisar={puedoAvisarEnCamino} miEstado={miEnCamino}
            resumen={resumenEnCamino(conteoDeFilas(filasEnCamino))} lista={organizo ? listaParaQuienRecibe(filasEnCamino) : []}>
            {punto.texto && <p className={estilos.puntoVisible}>Punto de encuentro: {punto.texto}</p>}
            <PuntoSinCargar evento={evento} quien={quien} punto={punto} />
            {senasDeOtros.length > 0 && (
              <ul className={estilos.senas} aria-label="Señas para encontrarse">
                {senasDeOtros.map((x) => <li key={x.perfilId}><b>{nombreConInicial(x.nombre)}</b> · {x.texto}</li>)}
              </ul>
            )}
            {conComoLlegar && lugar && <ComoLlegar lugar={lugar} />}
          </EnCamino>
        )}

        {horaDeLlegar && (
          <div className={estilos.llegada} aria-label="Llegada">
            {yaLlegue ? <p className={estilos.yaLlegaste}>{textoLlegaste(selloDeHoy)}</p> : <BotonYaLlegue eventoId={evento.id} lugar={lugar ? { latitud: lugar.latitud, longitud: lugar.longitud } : null} />}
            {yaEstan && <p className={ui.nota}>{yaEstan}</p>}
          </div>
        )}
        {conMeQuieroIr && <MeQuieroIr eventoId={evento.id} yaMeFui={yaMeFui} enlaceContacto={enlaceContacto} compartiendo={compartiendo} />}

        {conAlguienBloqueado && <AlguienQueBloqueaste eventoId={evento.id} url={url} puedeIrse={!horaDeLlegar} />}

        {conOtraMesa && <OtraMesa eventoId={evento.id} slug={comunidad.slug} parecida={parecida} />}

        <div className={estilos.acciones}>
          {puedeApuntarse && !confirmarSumarme && <BotonVoy eventoId={evento.id} codigoInvitacion={teInvito ? codigoQueTrae : null} contador={{ minimo: evento.minimo, van: evento.inscritos }}
            texto={liberado ? 'Yo voy' : undefined} />}
          {voy && !evento.cancelado && !horaDeLlegar && !conAlguienBloqueado && <BotonYaNoVoy eventoId={evento.id} />}
          {publicado && !evento.cancelado && <BotonCompartir className={`${ui.boton} ${ui.suave} ${ui.bloque}`} texto={textoParaCompartir(evento, lugar, urlParaCompartir, organizo)}>Compartir</BotonCompartir>}
        </div>
        {puedoCancelar && (organizo
          ? <CancelarMisGanas eventoId={evento.id} cuantasMas={asistentes.filter((a) => a.perfilId !== perfil.id).length} conOtroDia={comunidad !== null} />
          : <CancelarComoAdmin eventoId={evento.id} />)}
      </section>

      {publicado && !evento.cancelado && (
        <section className={`${com.seccion} ${portada.quienesVan}`}>
          <h2 className={com.seccionTitulo}>Quiénes van</h2>
          {evento.inscritos === 0 ? (
            <p className={ui.nota}>Todavía nadie. Sé la primera persona.</p>
          ) : !voy && !organizo ? (
            <p className={ui.nota}>{textoCuantosVan(evento.inscritos)}</p>
          ) : (
            <CarasDePersonas personas={asistentes} miId={perfil.id} etiqueta="Quiénes van" />
          )}
        </section>
      )}

      {conRecuerdos && (
        <Recuerdos eventoId={evento.id} perfilId={perfil.id} recuerdos={recuerdos} puedoSubir={puedoSubirFoto} quedan={recuerdosQueQuedan(misFotos)} />
      )}

      {comunidad && (
        <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}`}>Ir a {comunidad.nombre}</Link>
      )}
    </>
  );
}

export default function PaginaEncuentro({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={420} />}>
      <Detalle params={params} busqueda={searchParams} />
    </Suspense>
  );
}
