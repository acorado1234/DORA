/**
 * PÁGINA EDITAR COMUNIDAD: quien la creó cambia nombre, de qué se trata, descripción y color,
 * y (solo en abiertas) sus redes: Instagram, TikTok y web.
 * La dirección no cambia (los enlaces ya compartidos siguen sirviendo). La base revisa quién edita.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FormularioRedes } from '@/componentes/comunidades/RedesComunidad';
import { FormularioComunidad } from '@/componentes/formularios/FormularioComunidad';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { obtenerComunidad } from '@/datos/comunidades';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { COLORES_COMUNIDAD } from '@/dominio/catalogos';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Editar comunidad' };

async function Contenido({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { perfil } = await exigirPerfil();
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) notFound();
  if (comunidad.creadaPor !== perfil.id) {
    return <div className={ui.tarjeta}><p className={ui.titulo}>Solo quien creó la comunidad la edita</p></div>;
  }
  return (
    <>
      <FormularioComunidad editar={{
        id: comunidad.id,
        inicial: {
          nombre: comunidad.nombre, area: comunidad.area ?? '', descripcion: comunidad.descripcion ?? '',
          color: comunidad.color ?? COLORES_COMUNIDAD[0], formaDeEntrar: comunidad.formaDeEntrar,
        },
      }} />
      {comunidad.tipo === 'abierta' && <FormularioRedes comunidadId={comunidad.id} actuales={comunidad.redes} />}
    </>
  );
}

export default function PaginaEditarComunidad({ params }: { params: Promise<{ slug: string }> }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={480} />}>
      <Contenido params={params} />
    </Suspense>
  );
}
