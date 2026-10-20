/**
 * PÁGINA DE UNA COMUNIDAD: portada con su color, cuánto le falta para nacer,
 * quiénes están, y los botones de unirse e invitar por WhatsApp.
 */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Suspense, type CSSProperties } from 'react';
import { BotonInvitar, BotonMembresia } from '@/componentes/comunidades/BotonesComunidad';
import { AvatarComunidad, colorDe, PildoraArea, ProgresoNacer, SelloOficial } from '@/componentes/comunidades/PiezasComunidad';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { miembrosDe, obtenerComunidad } from '@/datos/comunidades';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { faltanParaNacer } from '@/dominio/comunidades';
import { iniciales } from '@/dominio/perfiles';
import estilos from '@/componentes/comunidades/comunidades.module.css';
import ui from '@/componentes/ui/ui.module.css';

export const metadata: Metadata = { title: 'Comunidad' };

async function direccionDe(slug: string): Promise<string> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? '';
  const protocolo = h.get('x-forwarded-proto') ?? 'https';
  return `${protocolo}://${host}/comunidades/${slug}`;
}

async function Detalle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { perfil } = await exigirPerfil();
  const comunidad = await obtenerComunidad(slug);
  if (!comunidad) notFound();

  const [miembros, url] = await Promise.all([miembrosDe(comunidad.id), direccionDe(comunidad.slug)]);
  const soyMiembro = miembros.some((m) => m.perfilId === perfil.id);
  const faltan = faltanParaNacer(comunidad);
  const soyQuienLaCreo = comunidad.creadaPor === perfil.id;

  return (
    <>
      <section className={estilos.portada} style={{ '--c': colorDe(comunidad) } as CSSProperties}>
        <AvatarComunidad comunidad={comunidad} grande />
        <h1 className={estilos.titulo}>{comunidad.nombre}</h1>
        <div className={estilos.fila} style={{ justifyContent: 'flex-start' }}>
          <PildoraArea area={comunidad.area} />
          {comunidad.verificada && <SelloOficial />}
        </div>
        {comunidad.descripcion && <p className={estilos.descripcion}>{comunidad.descripcion}</p>}
      </section>

      <section className={ui.tarjeta}>
        <ProgresoNacer comunidad={comunidad} />
        {soyQuienLaCreo && faltan > 0 && (
          <p className={ui.nota}>Vos la creaste. Invitá a {faltan === 1 ? 'una persona más' : `${faltan} personas`} para que nazca.</p>
        )}
        <div className={estilos.acciones}>
          <BotonMembresia comunidadId={comunidad.id} soyMiembro={soyMiembro} />
          <BotonInvitar nombre={comunidad.nombre} url={url} faltan={faltan} />
        </div>
      </section>

      <section className={estilos.seccion}>
        <h2 className={estilos.seccionTitulo}>Quiénes están</h2>
        <ul className={estilos.caras} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {miembros.map((m) => (
            <li key={m.perfilId} className={estilos.cara}>
              <b aria-hidden="true">{iniciales(m.nombre)}</b>
              <span>{m.perfilId === perfil.id ? 'Vos' : m.nombre.split(' ')[0]}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function PaginaComunidad({ params }: { params: Promise<{ slug: string }> }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 320 }} />}>
      <Detalle params={params} />
    </Suspense>
  );
}
