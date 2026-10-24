/**
 * PÁGINA NUEVO ENCUENTRO: armar un evento desde una comunidad que ya nació.
 * Si es el primer presencial de quien organiza, el formulario pide por qué y para quién.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FormularioEvento } from '@/componentes/formularios/FormularioEvento';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { obtenerComunidad } from '@/datos/comunidades';
import { tienePresencialAprobado } from '@/datos/eventos';
import { lugaresActivos } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { nacio } from '@/dominio/comunidades';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Nuevo encuentro' };

async function Contenido({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { perfil } = await exigirPerfil();
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) notFound();

  if (!nacio(comunidad)) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Primero tiene que nacer</p>
        <p className={ui.nota}>Los encuentros se arman cuando la comunidad llega a 5. Invitá a quienes faltan.</p>
        <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/comunidades/${slug}`}>Volver a la comunidad</Link>
      </div>
    );
  }

  const [lugares, aprobado] = await Promise.all([lugaresActivos(), tienePresencialAprobado(perfil.id)]);
  return <FormularioEvento slug={slug} comunidad={comunidad.nombre} lugares={lugares} pideProposito={!aprobado} />;
}

export default function PaginaNuevoEncuentro({ params }: { params: Promise<{ slug: string }> }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 480 }} />}>
      <Contenido params={params} />
    </Suspense>
  );
}
