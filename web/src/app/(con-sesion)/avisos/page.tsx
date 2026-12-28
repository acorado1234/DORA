/**
 * PÁGINA AVISOS: lo que pasó con tus ganas (faltan 2, se armó, aprobadas, no publicadas).
 * "¿Seguís yendo?" se contesta aquí mismo con un toque mientras no empiecen.
 * Cada aviso lleva a sus ganas (o, para el equipo de DORA, a Cuidado). Al abrir la página, los nuevos se marcan como leídos.
 * Se ven de a 30; "Ver más" trae los siguientes (?antes=<cursor>, ver dominio/paginas.ts).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AvisoSinConfig } from '@/componentes/ui/AvisoSinConfig';
import { Esqueleto } from '@/componentes/ui/Esqueleto';
import { marcarTodosLeidos, misAvisos, type Aviso } from '@/datos/avisos';
import { confirmacionesDe } from '@/datos/eventos';
import { SeguisYendo } from '@/componentes/eventos/SeguisYendo';
import { respuestaSeguisYendo, sePuedeContestar, type RespuestaSeguisYendo } from '@/dominio/confirmaciones';
import { exigirPerfil } from '@/datos/sesion';
import { leerConfigSupabase } from '@/datos/supabase/config';
import { enlaceDeAviso, textoDeAviso } from '@/dominio/avisos';
import { haceCuanto } from '@/dominio/publicaciones';
import { cursorATexto, leerCursor } from '@/dominio/paginas';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './avisos.module.css';
import { EstadoVacio } from '@/componentes/ui/EstadoVacio';

export const metadata: Metadata = { title: 'Avisos' };

/** Para cada "¿Seguís yendo?" que todavía se puede contestar: qué dijo (o si falta). */
async function respuestasPendientes(avisos: Aviso[], perfilId: string, ahora: Date): Promise<Map<string, RespuestaSeguisYendo>> {
  const porContestar = avisos.filter((a) => a.tipo === 'seguis_yendo' && a.iniciaEn
    && sePuedeContestar({ modalidad: 'presencial', iniciaEn: a.iniciaEn, cancelado: a.cancelado }, ahora));
  const respuestas = await Promise.all(porContestar.map(async (a) => {
    const filas = await confirmacionesDe(a.eventoId);
    return [a.id, respuestaSeguisYendo(filas.find((f) => f.perfilId === perfilId) ?? null)] as const;
  }));
  return new Map(respuestas);
}

type Parametros = Promise<{ antes?: string | string[] }>;

async function Lista({ parametros }: { parametros: Parametros }) {
  const { perfil } = await exigirPerfil();
  const desde = leerCursor((await parametros).antes);
  const { filas: avisos, siguiente } = await misAvisos(desde);
  if (avisos.some((a) => !a.leido)) await marcarTodosLeidos();
  if (avisos.length === 0 && desde) {
    return <EstadoVacio titulo="Ya viste todos tus avisos" texto="No hay más para atrás." accion={{ texto: 'Volver a los más nuevos', href: '/avisos' }} />;
  }
  if (avisos.length === 0) {
    return (
      <EstadoVacio titulo="Nada nuevo por ahora" texto="Cuando a tus ganas les falten 2 o se armen, aparece aquí."
        accion={{ texto: 'Ver lo que hay cerca', href: '/inicio' }} />
    );
  }
  const ahora = new Date();
  const respuestas = await respuestasPendientes(avisos, perfil.id, ahora);
  return (
    <>
    <ul className={estilos.lista} aria-label="Avisos">
      {avisos.map((a) => (
        <li key={a.id}>
          <Link href={enlaceDeAviso(a.tipo, a.eventoId, a.slugComunidad)} className={estilos.fila} data-nuevo={!a.leido}>
            <i aria-hidden="true" />
            <span><b>{textoDeAviso(a.tipo, a.titulo, a.quien ?? undefined)}</b><span>{haceCuanto(a.creado, ahora)}</span></span>
          </Link>
          <PreguntaDelAviso eventoId={a.eventoId} respuesta={respuestas.get(a.id)} />
        </li>
      ))}
    </ul>
    {siguiente && <Link href={`/avisos?antes=${encodeURIComponent(cursorATexto(siguiente))}`} className={`${ui.boton} ${ui.suave}`}>Ver más</Link>}
    </>
  );
}

function PreguntaDelAviso({ eventoId, respuesta }: { eventoId: string; respuesta: RespuestaSeguisYendo | undefined }) {
  if (!respuesta || respuesta === 'no_voy') return null;
  return <div className={estilos.pregunta}><SeguisYendo eventoId={eventoId} respuesta={respuesta} /></div>;
}

export default function PaginaAvisos({ searchParams }: { searchParams: Parametros }) {
  if (!leerConfigSupabase()) return <AvisoSinConfig />;
  return (
    <div className={ui.columna}>
      <h1 className={ui.titulo} style={{ fontSize: 22 }}>Avisos</h1>
      <Suspense fallback={<Esqueleto alto={200} />}>
        <Lista parametros={searchParams} />
      </Suspense>
    </div>
  );
}
