/**
 * PÁGINA NUEVO ENCUENTRO: armar un evento desde una comunidad que ya nació.
 * Si es el primer presencial de quien organiza, el formulario pide por qué y para quién.
 * Con ?repetir=<id> (unas ganas tuyas de esta comunidad), arranca lleno para armarlas otra vez,
 * y al publicarlas les avisa a quienes dijeron "Yo también" en las anteriores.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FormularioEvento } from '@/componentes/formularios/FormularioEvento';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { obtenerComunidad } from '@/datos/comunidades';
import { obtenerEvento, tienePresencialAprobado } from '@/datos/eventos';
import { lugaresActivos } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { nacio } from '@/dominio/comunidades';
import { copiarGanasParaRepetir } from '@/dominio/eventos';
import { esIdValido } from '@/dominio/ids';
import ui from '@/componentes/ui/ui.module.css';
import { NACE } from '@/dominio/catalogos';

export const metadata: Metadata = { title: 'Tengo ganas de…' };

type Busqueda = Promise<{ repetir?: string | string[] }>;

async function Contenido({ params, busqueda }: { params: Promise<{ slug: string }>; busqueda: Busqueda }) {
  const { slug } = await params;
  const { repetir } = await busqueda;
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

  const idRepetir = typeof repetir === 'string' && esIdValido(repetir) ? repetir : null;
  const [lugares, aprobado, anterior] = await Promise.all([
    lugaresActivos(), tienePresencialAprobado(perfil.id), idRepetir ? obtenerEvento(idRepetir) : Promise.resolve(null),
  ]);
  const esMia = anterior && anterior.organizadorId === perfil.id && anterior.comunidadId === comunidad.id;
  const inicial = esMia ? copiarGanasParaRepetir(anterior) : undefined;
  return <FormularioEvento slug={slug} comunidad={comunidad.nombre} lugares={lugares} pideProposito={!aprobado} inicial={inicial} vieneDe={esMia ? anterior.id : undefined} />;
}

export default function PaginaNuevoEncuentro({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Busqueda }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 480 }} />}>
      <Contenido params={params} busqueda={searchParams} />
    </Suspense>
  );
}
