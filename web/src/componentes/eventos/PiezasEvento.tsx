/**
 * PIEZAS DE EVENTO: estado, progreso hacia el mínimo, portada "Noche viva" y tarjeta para listas.
 * Componentes de servidor (solo dibujan); el estado lo calcula dominio/eventos.
 */
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Evento } from '@/datos/eventos';
import type { Lugar } from '@/datos/lugares';
import { conDuracion, textoDeDuracion } from '@/dominio/duracion';
import { estadoEvento, faltanParaDespegar, textoFaltanPersonas, textoSeLiberoUnLugar, type EstadoEvento } from '@/dominio/eventos';
import { textoDelCosto } from '@/dominio/costo';
import { luzDeInteres } from '@/componentes/ui/luz';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

type Tono = 'luz' | 'aviso' | 'tenue';

/** Lo que dice el estado de un evento, en palabras de DORA. */
function textoDelEstado(e: Evento, estado: EstadoEvento): { texto: string; tono: Tono } {
  if (e.revision === 'pendiente' && !e.cancelado) return { texto: 'En revisión', tono: 'aviso' };
  if (e.revision === 'rechazada' && !e.cancelado) return { texto: 'No se publicó', tono: 'tenue' };
  switch (estado) {
    case 'despegando': return { texto: textoFaltanPersonas(e.minimo, e.inscritos), tono: 'tenue' };
    case 'confirmado': return { texto: 'Se armó', tono: 'luz' };
    case 'lleno': return { texto: 'Lleno', tono: 'luz' };
    case 'falta_uno': return { texto: textoSeLiberoUnLugar(faltanParaDespegar(e)), tono: 'aviso' };
    case 'realizado': return { texto: 'Se hizo', tono: 'tenue' };
    case 'apagado': return { texto: 'Todavía no se armó', tono: 'tenue' };
    case 'cancelado': return { texto: 'Se canceló', tono: 'tenue' };
  }
}

export function EstadoDelEvento({ evento }: { evento: Evento }) {
  const { texto, tono } = textoDelEstado(evento, estadoEvento(evento));
  return <span className={estilos.estado} data-tono={tono}><i aria-hidden="true" />{texto}</span>;
}

/** En qué momento están unas ganas para su portada "Noche viva": armándose, ya armadas o ninguno (portada de siempre). */
export type MomentoDeGanas = 'armandose' | 'armada' | null;

export function momentoDeGanas(estado: EstadoEvento, publicado: boolean): MomentoDeGanas {
  if (!publicado) return null;
  if (estado === 'despegando') return 'armandose';
  if (estado === 'confirmado' || estado === 'lleno') return 'armada';
  return null;
}

/**
 * Portada "Noche viva" de unas ganas: armándose o ya armadas, la tarjeta se enciende con la luz de su interés,
 * el título va grande y delgado, cuándo y dónde en vidrio, y la barra de "faltan" fina. Ya armadas, la luz sube,
 * punto de encuentro, seña y "Cómo llegar" van en renglones de vidrio, y quiénes van en una sección de vidrio.
 */
export function portadaDeGanas(area: string | null, momento: MomentoDeGanas): {
  encendida: boolean; tarjeta: string; estilo?: CSSProperties; titulo: string; datos: string; quienesVan: string;
} {
  if (!momento) return { encendida: false, tarjeta: `${ui.tarjeta} ${estilos.portada}`, titulo: estilos.nombre, datos: estilos.datos, quienesVan: '' };
  const armada = momento === 'armada';
  return {
    encendida: true,
    tarjeta: `${ui.tarjeta} ${estilos.portada} ${ui.encendida}${armada ? ` ${estilos.armada}` : ''}`,
    estilo: luzDeInteres(area),
    titulo: `${ui.tituloGrande} ${estilos.partir}`,
    datos: `${estilos.datos} ${estilos.enVidrio}`,
    quienesVan: armada ? estilos.enVidrioSeccion : '',
  };
}

/** La barra hacia el mínimo; `fina` en la portada "Noche viva". */
export function claseDeBarra(fina: boolean): string {
  return fina ? `${estilos.barra} ${estilos.fina}` : estilos.barra;
}

export function ProgresoEvento({ evento, fina = false }: { evento: Evento; fina?: boolean }) {
  const avance = Math.min(1, evento.inscritos / evento.minimo);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className={claseDeBarra(fina)} role="img" aria-label={`${evento.inscritos} de ${evento.minimo} para que se arme`}>
        <i style={{ width: `${Math.max(avance * 100, 4)}%` }} />
      </div>
      <div className={estilos.textoProgreso}>
        <span>Se arma con {evento.minimo}</span>
        <span>{evento.inscritos} {evento.inscritos === 1 ? 'va' : 'van'}{evento.maximo ? ` · cupo ${evento.maximo}` : ''}</span>
      </div>
    </div>
  );
}

const DIA = new Intl.DateTimeFormat('es-GT', { day: 'numeric', timeZone: 'America/Guatemala' });
const MES = new Intl.DateTimeFormat('es-GT', { month: 'short', timeZone: 'America/Guatemala' });

export function dondeEs(evento: Evento, lugar: Lugar | null): string {
  if (evento.modalidad === 'virtual') return 'Virtual';
  if (!lugar) return 'Lugar por confirmar';
  return lugar.zona ? `${lugar.nombre} · ${lugar.zona}` : lugar.nombre;
}

/**
 * Una fila de unas ganas para listas. Arriba, cuánto dura y cuándo ("Una hora · jueves 7 p. m.");
 * `cuando` cambia el día por "Hoy a las 10:00"; `comunidad` dice
 * de dónde son; `extra` es una línea más (ej. "Van juntos · Mario R.").
 */
function cuandoConDuracion(evento: Evento, cuando?: string): string {
  return cuando ? conDuracion(evento.duracionMin, cuando) : textoDeDuracion(evento.duracionMin, evento.iniciaEn);
}

/** Con `area` (aunque sea null) la tarjeta se enciende con la luz de su interés ("Noche viva"). */
export function TarjetaEvento({ evento, lugar, cuando, comunidad, extra, area }: {
  evento: Evento; lugar: Lugar | null; cuando?: string; comunidad?: string; extra?: string; area?: string | null;
}) {
  const costo = textoDelCosto(evento.costo);
  const encendida = area !== undefined;
  return (
    <Link href={`/eventos/${evento.id}`} className={encendida ? `${estilos.tarjeta} ${ui.encendida}` : estilos.tarjeta}
      style={encendida ? luzDeInteres(area) : undefined}>
      <span className={estilos.dia} aria-hidden="true">
        <b>{DIA.format(evento.iniciaEn)}</b>
        <span>{MES.format(evento.iniciaEn).replace('.', '')}</span>
      </span>
      <span className={estilos.info}>
        <span className={estilos.titulo}>{evento.titulo}</span>
        <span className={estilos.donde}>{cuandoConDuracion(evento, cuando)} · {dondeEs(evento, lugar)}</span>
        {comunidad && <span className={estilos.donde}>{comunidad}</span>}
        {costo && <span className={estilos.donde}>{costo}</span>}
        {extra && <span className={estilos.extra}>{extra}</span>}
        <EstadoDelEvento evento={evento} />
      </span>
    </Link>
  );
}
