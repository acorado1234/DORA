'use client';
/**
 * LISTA POR REVISAR (admin): los presenciales que esperan a una persona de DORA (regla de fuego 3),
 * con lo necesario para decidir y los botones Aprobar o Rechazar.
 */
import Link from 'next/link';
import { useActionState } from 'react';
import { revisarEventoAccion, type EstadoRevisar } from '@/app/(con-sesion)/admin/revisar/acciones';
import type { EventoPorRevisar } from '@/datos/eventos';
import { esperaDeRevision, fechaCorta } from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './revisar.module.css';

const INICIAL: EstadoRevisar = {};

function Decision({ evento }: { evento: EventoPorRevisar }) {
  const [{ error }, accion, enviando] = useActionState(revisarEventoAccion, INICIAL);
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
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

function Tarjeta({ evento, ahora }: { evento: EventoPorRevisar; ahora: Date }) {
  const espera = esperaDeRevision(evento.creado, ahora);
  const { lugar } = evento;
  return (
    <li className={estilos.tarjeta}>
      <span className={estilos.espera} data-vencida={espera.vencida}>{espera.texto}</span>
      <b className={estilos.titulo}>{evento.titulo}</b>
      <dl className={estilos.datos}>
        <dt>Cuándo</dt><dd>{fechaCorta(evento.iniciaEn)}</dd>
        <dt>Dónde</dt>
        <dd>
          {lugar ? `${lugar.nombre}${lugar.zona ? ` · ${lugar.zona}` : ''}` : 'Sin lugar'}
          {lugar && <span>{lugar.direccion}</span>}
          {evento.detalleLugar && <span>{evento.detalleLugar}</span>}
        </dd>
        <dt>Comunidad</dt>
        <dd>{evento.comunidad ? <Link href={`/comunidades/${evento.comunidad.slug}`}>{evento.comunidad.nombre}</Link> : 'Sin comunidad'}</dd>
        <dt>Organiza</dt><dd>{evento.organizador}</dd>
        {evento.proposito && (<><dt>Para qué</dt><dd>{evento.proposito}</dd></>)}
      </dl>
      <Decision evento={evento} />
    </li>
  );
}

export function ListaPorRevisar({ eventos, ahora }: { eventos: EventoPorRevisar[]; ahora: Date }) {
  if (eventos.length === 0) {
    return (
      <div className={ui.tarjeta}>
        <p className={ui.titulo}>Nada por revisar</p>
        <p className={ui.nota}>Cuando alguien arme su primer encuentro en persona, aparece aquí.</p>
      </div>
    );
  }
  return (
    <ul className={estilos.lista} aria-label="Encuentros por revisar">
      {eventos.map((e) => <Tarjeta key={e.id} evento={e} ahora={ahora} />)}
    </ul>
  );
}
