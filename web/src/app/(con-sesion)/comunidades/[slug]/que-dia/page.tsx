/**
 * PÁGINA "¿QUÉ DÍA LES QUEDA?" (s63-2): proponer 2 o 3 horarios para que la comunidad vote.
 * Solo miembros 18+ de una comunidad abierta que ya nació; a quien no, se le dice el camino.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FormularioQueDia } from '@/componentes/formularios/FormularioQueDia';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { miembrosDe, obtenerComunidad } from '@/datos/comunidades';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { nacio } from '@/dominio/comunidades';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: '¿Qué día les queda?' };

function Camino({ slug, texto }: { slug: string; texto: string }) {
  return (
    <div className={ui.tarjeta}>
      <p className={ui.nota}>{texto}</p>
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={`/comunidades/${slug}`}>Volver a la comunidad</Link>
    </div>
  );
}

async function Contenido({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { perfil } = await exigirPerfil();
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) notFound();
  if (comunidad.tipo !== 'abierta' || !perfil.esAdulto) return <Camino slug={slug} texto="Las votaciones de día son de las comunidades abiertas, para mayores de 18." />;
  if (!nacio(comunidad)) return <Camino slug={slug} texto="Primero tiene que nacer. Invitá a quienes faltan y después preguntan el día." />;
  const soyMiembro = (await miembrosDe(comunidad.id)).some((m) => m.perfilId === perfil.id);
  if (!soyMiembro) return <Camino slug={slug} texto="Primero unite a la comunidad y después preguntás el día." />;
  return <FormularioQueDia slug={slug} comunidad={comunidad.nombre} />;
}

export default function PaginaQueDia({ params }: { params: Promise<{ slug: string }> }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<Esqueleto alto={320} />}>
      <Contenido params={params} />
    </Suspense>
  );
}
