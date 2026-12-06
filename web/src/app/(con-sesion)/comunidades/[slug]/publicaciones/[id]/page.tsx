/**
 * UNA PUBLICACIÓN DEL PERFIL DE UNA COMUNIDAD: la misma tarjeta de "Para vos" (fotos, me gusta, Seguir, compartir),
 * con volver a la comunidad, Reportar (si no es tuya) y, para quien creó la comunidad, Ocultar lo ajeno.
 * La base decide si se puede ver (18+ con sesión; nunca de una institución).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { OcultarPublicacion } from '@/componentes/comunidades/OcultarPublicacion';
import { Reportar } from '@/componentes/comunidades/Reportar';
import { TarjetaParaVos } from '@/componentes/feed/TarjetaParaVos';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { obtenerComunidad } from '@/datos/comunidades';
import { direccionPublica } from '@/datos/direccion';
import { laSigo, publicacionDeFeed } from '@/datos/feed';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { esIdValido } from '@/dominio/ids';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Publicación' };

type Parametros = Promise<{ slug: string; id: string }>;

async function Contenido({ parametros }: { parametros: Parametros }) {
  const [{ perfil }, { slug, id }] = await Promise.all([exigirPerfil(), parametros]);
  if (!esIdValido(id)) notFound();
  const [comunidad, publicacion, direccion] = await Promise.all([obtenerComunidad(slug), publicacionDeFeed(id), direccionPublica('')]);
  if (!comunidad || !publicacion || publicacion.comunidadId !== comunidad.id) notFound();
  const sigo = await laSigo(comunidad.id, perfil.id);
  const esMia = publicacion.autorId === perfil.id;
  return (
    <>
      <Link className={`${ui.boton} ${ui.suave}`} href={`/comunidades/${comunidad.slug}#publicaciones`}>← {comunidad.nombre}</Link>
      <TarjetaParaVos direccion={direccion} p={{
        id: publicacion.id, texto: publicacion.texto, meGusta: publicacion.meGusta, creada: publicacion.creada,
        fotos: publicacion.fotos, mioMeGusta: publicacion.mioMeGusta, laSigo: sigo,
        comunidad: { id: comunidad.id, slug: comunidad.slug, nombre: comunidad.nombre, color: comunidad.color, area: comunidad.area },
      }} />
      {!esMia && <Reportar objetoId={publicacion.id} tipo="publicacion" />}
      {!esMia && comunidad.creadaPor === perfil.id && <OcultarPublicacion publicacionId={publicacion.id} />}
    </>
  );
}

export default function PaginaPublicacion({ params }: { params: Parametros }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={520} />}>
      <Contenido parametros={params} />
    </Suspense>
  );
}
