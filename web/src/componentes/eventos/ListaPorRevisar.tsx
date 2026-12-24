'use client';
/**
 * LISTA POR REVISAR (admin): los presenciales que esperan a una persona de DORA (regla de fuego 3),
 * con lo necesario para decidir y los botones Aprobar o Rechazar.
 * Aprobar manda el texto y lo que hace falta que se leyeron: si cambiaron mientras tanto, no se aprueba y se ve el nuevo.
 * Si traen un lugar nuevo del mapa, se ve qué revisar y el enlace al mapa; Aprobar lo deja en el catálogo
 * y "Rechazar lugar" lo descarta.
 */
import { TEXTO_ESPERA_POR_REPORTE } from '@/dominio/revision-por-reporte';
import Link from 'next/link';
import { useActionState } from 'react';
import { revisarEventoAccion, type EstadoRevisar } from '@/app/(con-sesion)/admin/revisar/acciones';
import type { EventoPorRevisar, LugarPorRevisar } from '@/datos/eventos';
import { esperaDeRevision, fechaCorta } from '@/dominio/eventos';
import { enlaceEnMapa, nombreDeTipo, nombreDeTipoOsm } from '@/dominio/lugares';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './revisar.module.css';

const INICIAL: EstadoRevisar = {};

function Decision({ evento }: { evento: EventoPorRevisar }) {
  const { titulo, descripcion, haceFalta } = evento;
  const [{ error }, accion, enviando] = useActionState(revisarEventoAccion.bind(null, { titulo, descripcion, haceFalta }), INICIAL);
  return (
    <form action={accion} className={estilos.botones}>
      <input type="hidden" name="eventoId" value={evento.id} />
      <button type="submit" name="decision" value="aprobar" className={`${ui.boton} ${ui.primario}`} disabled={enviando}
        aria-label={`Aprobar ${evento.titulo}`}>
        Aprobar
      </button>
      <button type="submit" name="decision" value="rechazar" className={`${ui.boton} ${ui.suave}`} disabled={enviando}
        aria-label={`Rechazar ${evento.titulo}`}>
        Rechazar
      </button>
      {evento.lugar?.nuevo && (
        <button type="submit" name="decision" value="rechazar_lugar" className={`${ui.boton} ${ui.suave} ${estilos.ancho}`} disabled={enviando}
          aria-label={`Rechazar el lugar de ${evento.titulo}`}>
          Rechazar lugar (y estas ganas)
        </button>
      )}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

const QUE_REVISAR = ['Que exista y esté abierto', 'Que sea público, con gente y encargado', 'Que no sea una casa ni una oficina'];

function LugarNuevo({ lugar }: { lugar: LugarPorRevisar }) {
  const enlace = enlaceEnMapa(lugar.osmId);
  return (
    <div className={estilos.lugarNuevo}>
      <p className={estilos.lugarNuevoTitulo}><span className={estilos.chip}>Lugar nuevo</span> {lugar.tipoOsm ? nombreDeTipoOsm(lugar.tipoOsm) : nombreDeTipo(lugar.tipo)}</p>
      <ul className={estilos.revisar} aria-label="Qué revisar del lugar">
        {QUE_REVISAR.map((t) => <li key={t}>{t}</li>)}
      </ul>
      {enlace && <a href={enlace} target="_blank" rel="noreferrer" className={estilos.mapa}>Ver en el mapa</a>}
    </div>
  );
}

/** La descripción que va a leer la gente, con sus renglones; si no hay, lo dice. */
export function DescripcionPorRevisar({ texto }: { texto: string | null }) {
  return <p className={estilos.descripcion} data-vacia={!texto}>{texto || 'Sin descripción'}</p>;
}

function Tarjeta({ evento, ahora, porReporte }: { evento: EventoPorRevisar; ahora: Date; porReporte: boolean }) {
  const espera = esperaDeRevision(evento.creado, ahora);
  const { lugar } = evento;
  return (
    <li className={estilos.tarjeta}>
      <span className={estilos.espera} data-vencida={espera.vencida}>{espera.texto}</span>
      {porReporte && <span className={estilos.porReporte}>{TEXTO_ESPERA_POR_REPORTE}</span>}
      <b className={estilos.titulo}>{evento.titulo}</b>
      <dl className={estilos.datos}>
        <dt>De qué se trata</dt><dd><DescripcionPorRevisar texto={evento.descripcion} /></dd>
        {evento.haceFalta && (<><dt>Hace falta</dt><dd>{evento.haceFalta}</dd></>)}
        <dt>Cuándo</dt><dd>{fechaCorta(evento.iniciaEn)}</dd>
        <dt>Dónde</dt>
        <dd>
          {lugar ? `${lugar.nombre}${lugar.zona ? ` · ${lugar.zona}` : ''}` : 'Sin lugar'}
          {lugar && <span>{lugar.direccion}</span>}
          {evento.detalleLugar && <span>{evento.detalleLugar}</span>}
        </dd>
        {lugar?.nuevo && (<><dt>Lugar</dt><dd><LugarNuevo lugar={lugar} /></dd></>)}
        <dt>Comunidad</dt>
        <dd>{evento.comunidad ? <Link href={`/comunidades/${evento.comunidad.slug}`}>{evento.comunidad.nombre}</Link> : 'Sin comunidad'}</dd>
        <dt>Organiza</dt><dd>{evento.organizador}</dd>
        {evento.proposito && (<><dt>Para qué</dt><dd>{evento.proposito}</dd></>)}
      </dl>
      <Decision evento={evento} />
    </li>
  );
}

/** `porReporte`: ids de las ganas que esperan por un "Algo no estuvo bien" (se marcan, el flujo de aprobar es el mismo). */
export function ListaPorRevisar({ eventos, ahora, porReporte = [], nombre = 'Encuentros por revisar' }: {
  eventos: EventoPorRevisar[]; ahora: Date; porReporte?: readonly string[]; nombre?: string;
}) {
  if (eventos.length === 0) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Nada por revisar</p>
        <p className={ui.nota}>Cuando alguien arme su primer encuentro en persona o elija un lugar nuevo del mapa, aparece aquí.</p>
      </div>
    );
  }
  return (
    <ul className={estilos.lista} aria-label={nombre}>
      {eventos.map((e) => <Tarjeta key={e.id} evento={e} ahora={ahora} porReporte={porReporte.includes(e.id)} />)}
    </ul>
  );
}
