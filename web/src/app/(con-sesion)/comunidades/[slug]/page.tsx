/**
 * PÁGINA DE UNA COMUNIDAD: su perfil, como Instagram (5 dic): el fondo de vidrio sale de su foto más nueva
 * (sin fotos, su color), sus números (seguidores, miembros, encuentros), Unirme + Seguir (solo abiertas),
 * y las secciones Publicaciones (la grilla con me gusta; sus miembros publican fotos), Ganas y Miembros.
 * También: cuánto le falta para nacer,
 * sus redes y la marca "Creador" (la pone DORA), quiénes están, y los botones de unirse e invitar por WhatsApp.
 * En una comunidad "Con invitación", el enlace de cada miembro lleva su código (?de=):
 * quien lo abre ve "Te invitó Ana M." y entra con él.
 * Antes de nacer muestra la sala de espera (lo que se abre); al nacer, la celebración
 * (una vez por miembro), lo que viene (las ganas de la comunidad) y el muro, que solo ven y usan sus miembros:
 * de a 30, lo más nuevo primero; "Ver más" trae lo anterior (?antes=<cursor>#muro, ver dominio/paginas.ts).
 * En "Lo que viene", sus miembros 18+ ven y votan "¿Qué día les queda?" (QueDia).
 * En la cabecera, a sus miembros, el hito celebrado ("Esta comunidad ya movió 25 personas", solo el escalón, s72-1b).
 * Arriba, a quien la organiza y solo si está callada, "¿Seguimos?" con "Armar" y "Ahora no" (Seguimos).
 * Quien creó una comunidad abierta tiene su "Enlace para la bio" (copiar y QR descargable).
 * Sin cuenta: la vista previa para compartir (cuántos son, nunca quiénes) y la tarjeta de WhatsApp. Nunca de una institución.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { BotonInvitar, BotonMembresia, BotonUnirmeConInvitacion, CambiarFormaDeEntrar } from '@/componentes/comunidades/BotonesComunidad';
import { EnlaceParaBio } from '@/componentes/comunidades/EnlaceParaBio';
import { CelebracionNacimiento } from '@/componentes/comunidades/CelebracionNacimiento';
import { Muro } from '@/componentes/comunidades/Muro';
import { QueDia } from '@/componentes/comunidades/QueDia';
import { Seguimos } from '@/componentes/comunidades/Seguimos';
import { SalaDeEspera } from '@/componentes/comunidades/SalaDeEspera';
import { ComunidadNoDisponible, VistaPublicaDeComunidad } from '@/componentes/comunidades/VistaPublica';
import { TarjetaEvento } from '@/componentes/eventos/PiezasEvento';
import { MarcaCreador, PildoraArea, ProgresoNacer, RedesDeLaComunidad, SelloOficial } from '@/componentes/comunidades/PiezasComunidad';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { HitoCelebrado } from '@/componentes/hitos/HitoCelebrado';
import { hitoDeLaComunidad } from '@/datos/hitos';
import { miCodigoDeComunidad, miembrosDe, obtenerComunidad, quienInvitaAComunidad, type Comunidad } from '@/datos/comunidades';
import { direccionPublica } from '@/datos/direccion';
import { eventosDeComunidad } from '@/datos/eventos';
import { soyGestorVerificado } from '@/datos/resumen-colegio';
import { lugaresActivos } from '@/datos/lugares';
import { muroDe } from '@/datos/publicaciones';
import { conFotos, fondoDeComunidad, laSigo, numerosDeComunidad, publicacionesDePerfil } from '@/datos/feed';
import { BotonSeguir } from '@/componentes/feed/BotonesFeed';
import { CabeceraDeComunidad, FondoDeComunidad, GrillaDePublicaciones, SeccionesDeComunidad } from '@/componentes/feed/PerfilDeComunidad';
import { PublicarFotos } from '@/componentes/feed/PublicarFotos';
import { comunidadParaCompartir, ganasPublicasDeComunidad, vistaPublicaDeComunidad } from '@/datos/publico';
import { qrDeEnlace } from '@/datos/qr';
import { exigirPerfil, obtenerUsuario } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { colorDeComunidad } from '@/dominio/catalogos';
import { hitoDeComunidad } from '@/dominio/hitos';
import { descripcionDeComunidadParaCompartir, faltanParaNacer, nombreArchivoQr, puedeLlevarEnlaceABio, puedeUnirseDirecto, seEntraConInvitacion, textoFormaDeEntrar } from '@/dominio/comunidades';
import { codigoInvitacionValido, enlaceConInvitacion, textoTeInvito } from '@/dominio/invitaciones';
import { CarasDePersonas } from '@/componentes/perfil/CarasDePersonas';
import { leerCursor } from '@/dominio/paginas';
import { muroAbierto } from '@/dominio/publicaciones';
import estilos from '@/componentes/comunidades/comunidades.module.css';
import ui from '@/componentes/ui/ui.module.css';

type Busqueda = Promise<{ de?: string | string[]; antes?: string | string[] }>;

/** La tarjeta que sale al pegar el enlace en WhatsApp: nombre, cuántos son, de qué se trata y quién invita. Nunca quiénes son. */
export async function generateMetadata({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Busqueda }): Promise<Metadata> {
  const { slug } = await params;
  const { de } = await searchParams;
  const vista = await comunidadParaCompartir(slug, codigoInvitacionValido(de) ? de : null);
  if (!vista) return { title: 'Comunidad' };
  const description = descripcionDeComunidadParaCompartir(vista);
  return {
    title: vista.nombre,
    description,
    openGraph: { title: vista.nombre, description, siteName: 'DORA', locale: 'es_GT', type: 'website' },
  };
}

/** Sin cuenta: la vista previa, con el código de quien invitó si el enlace lo trae. */
async function VistaSinCuenta({ slug, codigo }: { slug: string; codigo: string | null }) {
  const [vista, ganas] = await Promise.all([vistaPublicaDeComunidad(slug, codigo), ganasPublicasDeComunidad(slug)]);
  return vista ? <VistaPublicaDeComunidad slug={slug} codigo={codigo} vista={vista} ganas={ganas} /> : <ComunidadNoDisponible />;
}

/** El hito celebrado para sus miembros ("Esta comunidad ya movió 25 personas"): la base solo entrega el escalón. */
async function HitoParaMiembros({ comunidadId }: { comunidadId: string }) {
  const escalon = await hitoDeLaComunidad(comunidadId);
  return <HitoCelebrado texto={escalon === null ? null : hitoDeComunidad(escalon)} detalle="Personas que llegaron, con «Ya llegué» verificado." />;
}

/** Cómo entra quien todavía no es parte: Unirme, el enlace de un miembro, o el texto de cómo se entra. */
async function ComoEntrar({ comunidad, codigo }: { comunidad: Comunidad; codigo: string | null }) {
  if (puedeUnirseDirecto(comunidad)) return <BotonMembresia comunidadId={comunidad.id} soyMiembro={false} />;
  const quien = codigo && seEntraConInvitacion(comunidad) ? await quienInvitaAComunidad(codigo, comunidad.id) : null;
  if (quien && codigo) {
    return (
      <>
        <p className={estilos.camino}>{textoTeInvito(quien)}</p>
        <BotonUnirmeConInvitacion comunidadId={comunidad.id} codigo={codigo} />
      </>
    );
  }
  const texto = codigo && seEntraConInvitacion(comunidad) ? 'Ese enlace ya no sirve. Pedile uno nuevo a quien te invitó.' : textoFormaDeEntrar(comunidad.formaDeEntrar);
  return <p className={estilos.camino}>{texto}</p>;
}

async function Detalle({ params, busqueda }: { params: Promise<{ slug: string }>; busqueda: Busqueda }) {
  const { slug } = await params;
  const { de, antes } = await busqueda;
  const desde = leerCursor(antes);
  if (!(await obtenerUsuario())) return <VistaSinCuenta slug={slug} codigo={codigoInvitacionValido(de) ? de : null} />;
  const { perfil } = await exigirPerfil();
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) notFound();

  const esAbierta = comunidad.tipo === 'abierta';
  const [miembros, direccion, numeros, fondo, sigo, administro] = await Promise.all([
    miembrosDe(comunidad.id).then(conFotos), direccionPublica(`/comunidades/${comunidad.slug}`), numerosDeComunidad(comunidad.id),
    esAbierta ? fondoDeComunidad(comunidad.id) : Promise.resolve(null), esAbierta ? laSigo(comunidad.id, perfil.id) : Promise.resolve(false),
    comunidad.tipo === 'institucion' ? soyGestorVerificado(comunidad.id) : Promise.resolve(false),
  ]);
  const soyMiembro = miembros.some((m) => m.perfilId === perfil.id);
  const conInvitacion = seEntraConInvitacion(comunidad);
  // En "Con invitación", cada miembro comparte su propio enlace; quien no es parte no invita.
  const url = conInvitacion && soyMiembro ? enlaceConInvitacion(direccion, await miCodigoDeComunidad(comunidad.id)) : direccion;
  const faltan = faltanParaNacer(comunidad);
  const soyQuienLaCreo = comunidad.creadaPor === perfil.id;
  const abierta = muroAbierto(comunidad);
  const [publicaciones, eventos, lugares, delPerfil] = abierta
    ? await Promise.all([
      soyMiembro ? muroDe(comunidad.id, desde) : Promise.resolve({ filas: [], siguiente: null }), eventosDeComunidad(comunidad.id), lugaresActivos(),
      esAbierta ? publicacionesDePerfil(comunidad.id) : Promise.resolve([]),
    ])
    : [{ filas: [], siguiente: null }, [], [], []];
  const lugarDe = (id: string | null) => lugares.find((l) => l.id === id) ?? null;
  const qr = puedeLlevarEnlaceABio(comunidad, perfil.id) ? await qrDeEnlace(url) : null;
  const color = colorDeComunidad(comunidad);

  return (
    <>
      {abierta && soyMiembro && comunidad.tipo === 'abierta' && (
        <CelebracionNacimiento comunidadId={comunidad.id} nombre={comunidad.nombre} color={color} miembros={comunidad.miembros} />
      )}
      <FondoDeComunidad color={color} foto={fondo} />
      <CabeceraDeComunidad nombre={comunidad.nombre} color={color} numeros={numeros} marcas={(
        <div className={estilos.fila} style={{ justifyContent: 'flex-start' }}>
          <PildoraArea area={comunidad.area} />
          {comunidad.verificada && <SelloOficial />}
          {comunidad.deCreador && <MarcaCreador />}
        </div>
      )}>
        {comunidad.descripcion && <p className={estilos.descripcion}>{comunidad.descripcion}</p>}
        <RedesDeLaComunidad redes={comunidad.redes} />
        {soyMiembro && (
          <Suspense fallback={null}>
            <HitoParaMiembros comunidadId={comunidad.id} />
          </Suspense>
        )}
      </CabeceraDeComunidad>

      {abierta && soyMiembro && (
        <Suspense fallback={null}>
          <Seguimos comunidadId={comunidad.id} slug={comunidad.slug} nombre={comunidad.nombre} esInstitucion={comunidad.tipo === 'institucion'} />
        </Suspense>
      )}

      <section className={ui.tarjeta}>
        <ProgresoNacer comunidad={comunidad} />
        {soyQuienLaCreo && faltan > 0 && (
          <p className={ui.nota}>Vos la creaste. Invitá a {faltan === 1 ? 'una persona más' : `${faltan} personas`} para que nazca.</p>
        )}
        <div className={estilos.acciones}>
          {soyMiembro
            ? <BotonMembresia comunidadId={comunidad.id} soyMiembro />
            : <ComoEntrar comunidad={comunidad} codigo={codigoInvitacionValido(de) ? de : null} />}
          {esAbierta && !soyMiembro && <BotonSeguir comunidadId={comunidad.id} laSigo={sigo} nombre={comunidad.nombre} grande />}
          {(soyMiembro || !conInvitacion) && <BotonInvitar nombre={comunidad.nombre} url={url} faltan={faltan} />}
        </div>
        {soyQuienLaCreo && comunidad.tipo === 'abierta' && <CambiarFormaDeEntrar comunidadId={comunidad.id} actual={comunidad.formaDeEntrar} />}
        {soyQuienLaCreo && <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}/editar`}>Editar comunidad</Link>}
        {soyQuienLaCreo && comunidad.tipo === 'abierta' && <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}/panel`}>Ver panel</Link>}
        {administro && <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}/mes`}>Lo que movió tu colegio</Link>}
        {!abierta && <SalaDeEspera faltan={faltan} />}
      </section>

      {qr && <EnlaceParaBio enlace={url} qr={qr} archivo={nombreArchivoQr(comunidad.slug)} />}

      {abierta && esAbierta && <SeccionesDeComunidad ganas={eventos.length} />}

      {abierta && esAbierta && (
        <section className={estilos.seccion} id="publicaciones" aria-labelledby="titulo-publicaciones">
          <h2 className={estilos.seccionTitulo} id="titulo-publicaciones">Publicaciones</h2>
          {soyMiembro && <PublicarFotos comunidadId={comunidad.id} />}
          {delPerfil.length === 0
            ? <p className={ui.nota}>{soyMiembro ? 'Todavía no hay fotos. Las de su próximo encuentro pueden ser las primeras.' : 'Todavía no hay fotos.'}</p>
            : <GrillaDePublicaciones slug={comunidad.slug} publicaciones={delPerfil} />}
        </section>
      )}

      {abierta && (
        <section className={estilos.seccion} id="ganas">
          <h2 className={estilos.seccionTitulo}>Lo que viene</h2>
          {soyMiembro && esAbierta && perfil.esAdulto && (
            <Suspense fallback={null}><QueDia comunidadId={comunidad.id} slug={comunidad.slug} ahora={new Date()} /></Suspense>
          )}
          {eventos.length === 0
            ? <p className={ui.nota}>Todavía nada. {soyMiembro ? '¿Tirás las primeras ganas?' : ''}</p>
            : eventos.map((e) => <TarjetaEvento key={e.id} evento={e} lugar={lugarDe(e.lugarId)} />)}
          {soyMiembro && (
            <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/comunidades/${comunidad.slug}/eventos/nuevo`}>Tengo ganas de…</Link>
          )}
        </section>
      )}

      {abierta && soyMiembro && <Muro slug={comunidad.slug} pagina={publicaciones} desdeElPrincipio={!desde} miPerfilId={perfil.id} puedoOcultar={soyQuienLaCreo} />}
      {abierta && !soyMiembro && <p className={ui.nota} style={{ textAlign: 'center' }}>Unite para ver y escribir en el muro.</p>}

      <section className={estilos.seccion} id="miembros">
        <h2 className={estilos.seccionTitulo}>Quiénes están</h2>
        <CarasDePersonas personas={miembros} miId={perfil.id} etiqueta="Quiénes están" />
      </section>
    </>
  );
}

export default function PaginaComunidad({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={320} />}>
      <Detalle params={params} busqueda={searchParams} />
    </Suspense>
  );
}
