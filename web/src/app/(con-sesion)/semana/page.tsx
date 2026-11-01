/**
 * PÁGINA MI SEMANA: las ganas de la persona desde hoy (las que organiza y a las que dijo
 * "Yo también"), en dos grupos: "Se armó" y "Por armarse". Nunca queda vacía.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { TarjetaEvento } from '@/componentes/eventos/PiezasEvento';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { comunidadesPorIds } from '@/datos/comunidades';
import { misGanas, type Evento } from '@/datos/eventos';
import { lugaresActivos, obtenerLugar, type Lugar } from '@/datos/lugares';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { agruparMiSemana, cuandoEs } from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/eventos/eventos.module.css';

export const metadata: Metadata = { title: 'Mi semana' };

/** El catálogo trae los aprobados; un lugar en revisión (de quien organiza) se pide aparte. */
async function lugaresDe(eventos: Evento[]): Promise<Map<string, Lugar>> {
  const catalogo = new Map((await lugaresActivos()).map((l) => [l.id, l]));
  const faltan = [...new Set(eventos.map((e) => e.lugarId).filter((id): id is string => !!id && !catalogo.has(id)))];
  const extra = await Promise.all(faltan.map(obtenerLugar));
  for (const l of extra) if (l) catalogo.set(l.id, l);
  return catalogo;
}

function Grupo({ titulo, eventos, lugares, comunidades, ahora }: {
  titulo: string; eventos: Evento[]; lugares: Map<string, Lugar>; comunidades: Map<string, string>; ahora: Date;
}) {
  if (eventos.length === 0) return null;
  return (
    <section className={ui.tarjeta} aria-label={titulo}>
      <h2 className={ui.titulo}>{titulo}</h2>
      <div className={estilos.lista}>
        {eventos.map((e) => (
          <TarjetaEvento key={e.id} evento={e} lugar={e.lugarId ? lugares.get(e.lugarId) ?? null : null}
            cuando={cuandoEs(e.iniciaEn, ahora)} comunidad={e.comunidadId ? comunidades.get(e.comunidadId) : undefined} />
        ))}
      </div>
    </section>
  );
}

async function Contenido() {
  const { perfil } = await exigirPerfil();
  const eventos = await misGanas(perfil.id);
  const ahora = new Date();
  const { seArmo, porArmarse } = agruparMiSemana(eventos, ahora);
  const visibles = [...seArmo, ...porArmarse];

  if (visibles.length === 0) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Tu semana está libre</p>
        <p className={ui.nota}>Cuando tirés unas ganas o digás «Yo también», aparecen aquí.</p>
        <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href="/comunidades">Ver comunidades</Link>
      </div>
    );
  }

  const ids = [...new Set(visibles.map((e) => e.comunidadId).filter((id): id is string => !!id))];
  const [lugares, comunidades] = await Promise.all([lugaresDe(visibles), comunidadesPorIds(ids)]);
  const nombres = new Map(comunidades.map((c) => [c.id, c.nombre]));
  return (
    <>
      <Grupo titulo="Se armó" eventos={seArmo} lugares={lugares} comunidades={nombres} ahora={ahora} />
      <Grupo titulo="Por armarse" eventos={porArmarse} lugares={lugares} comunidades={nombres} ahora={ahora} />
    </>
  );
}

export default function PaginaMiSemana() {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <div className={ui.columna}>
      <h1 className={ui.titulo} style={{ fontSize: 22 }}>Mi semana</h1>
      <Suspense fallback={<div className={ui.tarjeta} aria-busy="true" style={{ minHeight: 240 }} />}>
        <Contenido />
      </Suspense>
    </div>
  );
}
