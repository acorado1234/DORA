'use client';
/**
 * FORMULARIO NUEVO ENCUENTRO: qué, cuándo, dónde y desde cuántos se hace.
 * Las reglas de fuego se explican en el momento, no como prohibiciones:
 * el mínimo arranca en 5, el presencial va en un lugar público y el primero se revisa.
 */
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { AvisoContacto } from './AvisoContacto';
import { crearEventoAccion, type EstadoCrearEvento } from '@/app/(con-sesion)/eventos/acciones';
import type { Lugar } from '@/datos/lugares';
import {
  DESCRIPCION_EVENTO_MAX, DURACIONES, HORAS_DECISION_PRESENCIAL, HORAS_DECISION_VIRTUAL, MINIMO_EVENTO, PROPOSITO_MAX, TITULO_EVENTO_MAX,
} from '@/dominio/eventos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from '@/componentes/eventos/eventos.module.css';

const INICIAL: EstadoCrearEvento = { errores: {} };

function Fallo({ texto }: { texto?: string }) {
  return texto ? <p className={ui.error}>{texto}</p> : null;
}

export function FormularioEvento({ slug, comunidad, lugares, pideProposito }: {
  slug: string; comunidad: string; lugares: Lugar[]; pideProposito: boolean;
}) {
  const [{ errores, datos, general }, accion, creando] = useActionState(crearEventoAccion, INICIAL);
  const [descripcion, setDescripcion] = useState(datos?.descripcion ?? '');
  const [modalidad, setModalidad] = useState(datos?.modalidad || (lugares.length > 0 ? 'presencial' : 'virtual'));
  const presencial = modalidad === 'presencial';

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      <input type="hidden" name="slug" value={slug} />
      <div>
        <p className={ui.eyebrow}>Nuevo encuentro · {comunidad}</p>
        <p className={ui.titulo} style={{ marginTop: 6 }}>¿Qué van a hacer?</p>
        <p className={ui.nota} style={{ marginTop: 4 }}>Se hace si llegan a su mínimo. Si no, se apaga solo y nadie queda colgado.</p>
      </div>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="titulo">Nombre</label>
        <input className={ui.entrada} id="titulo" name="titulo" maxLength={TITULO_EVENTO_MAX} placeholder="Ej. Práctica de guitarra"
          defaultValue={datos?.titulo} aria-invalid={!!errores.titulo} />
        <Fallo texto={errores.titulo} />
      </div>

      <fieldset className={ui.campo} style={{ border: 'none', margin: 0, padding: 0 }}>
        <legend className={ui.etiqueta} style={{ marginBottom: 6 }}>¿Dónde?</legend>
        <div className={estilos.opciones}>
          <label className={estilos.opcion}>
            <input type="radio" name="modalidad" value="presencial" checked={presencial} onChange={() => setModalidad('presencial')} />
            <b>En persona</b><span>En un lugar público</span>
          </label>
          <label className={estilos.opcion}>
            <input type="radio" name="modalidad" value="virtual" checked={!presencial} onChange={() => setModalidad('virtual')} />
            <b>Virtual</b><span>Con un enlace</span>
          </label>
        </div>
        <Fallo texto={errores.modalidad} />
      </fieldset>

      {presencial ? (
        <>
          <div className={ui.campo}>
            <label className={ui.etiqueta} htmlFor="lugarId">Lugar</label>
            {lugares.length > 0 ? (
              <select className={ui.entrada} id="lugarId" name="lugarId" defaultValue={datos?.lugarId ?? ''} aria-invalid={!!errores.lugarId}>
                <option value="" disabled>Elegí un lugar público</option>
                {lugares.map((l) => (
                  <option key={l.id} value={l.id}>{l.nombre}{l.zona ? ` · ${l.zona}` : ''}{l.seConsume ? ' · se consume' : ''}</option>
                ))}
              </select>
            ) : (
              <p className={estilos.sinLugares}>Todavía no hay lugares públicos en DORA. Por ahora, armalo virtual.</p>
            )}
            <Fallo texto={errores.lugarId} />
          </div>
          <div className={ui.campo}>
            <label className={ui.etiqueta} htmlFor="detalleLugar">Dentro del lugar (opcional)</label>
            <input className={ui.entrada} id="detalleLugar" name="detalleLugar" maxLength={200} placeholder="Ej. Mesas del fondo, segundo nivel"
              defaultValue={datos?.detalleLugar} />
            <Fallo texto={errores.detalleLugar} />
          </div>
          {pideProposito && (
            <div className={ui.campo}>
              <label className={ui.etiqueta} htmlFor="proposito">¿Por qué y para quién es?</label>
              <textarea className={ui.entrada} id="proposito" name="proposito" rows={2} maxLength={PROPOSITO_MAX}
                placeholder="Ej. Practicar en grupo, para quienes están empezando." defaultValue={datos?.proposito} aria-invalid={!!errores.proposito} />
              <p className={ui.nota}>Es tu primer encuentro en persona: una persona de DORA lo revisa antes de publicarlo. Así cuidamos a todos.</p>
              <Fallo texto={errores.proposito} />
            </div>
          )}
        </>
      ) : (
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="enlace">Enlace de la reunión (opcional)</label>
          <input className={ui.entrada} id="enlace" name="enlace" inputMode="url" placeholder="meet.google.com/…" defaultValue={datos?.enlace}
            aria-invalid={!!errores.enlace} />
          <p className={ui.nota}>Solo lo ven quienes se apuntan, cuando el encuentro llega a su mínimo.</p>
          <Fallo texto={errores.enlace} />
        </div>
      )}

      <div className={ui.dos}>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="fecha">Día</label>
          <input className={ui.entrada} id="fecha" name="fecha" type="date" defaultValue={datos?.fecha} aria-invalid={!!errores.fecha} />
        </div>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="hora">Hora</label>
          <input className={ui.entrada} id="hora" name="hora" type="time" defaultValue={datos?.hora} />
        </div>
      </div>
      <Fallo texto={errores.fecha} />
      <p className={ui.nota}>
        {presencial
          ? `${HORAS_DECISION_PRESENCIAL} h antes se decide: si llegaron al mínimo, se hace, y se pueden sumar más hasta 1 h antes.`
          : `${HORAS_DECISION_VIRTUAL} h antes se decide si se hace.`}
      </p>

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="duracionMin">Dura</label>
        <select className={ui.entrada} id="duracionMin" name="duracionMin" defaultValue={datos?.duracionMin ?? '120'}>
          {DURACIONES.map((d) => <option key={d.minutos} value={d.minutos}>{d.nombre}</option>)}
        </select>
        <Fallo texto={errores.duracionMin} />
      </div>

      <div className={ui.dos}>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="minimo">Se hace desde</label>
          <input className={ui.entrada} id="minimo" name="minimo" type="number" inputMode="numeric" min={MINIMO_EVENTO}
            defaultValue={datos?.minimo ?? String(MINIMO_EVENTO)} aria-invalid={!!errores.minimo} />
        </div>
        <div className={ui.campo}>
          <label className={ui.etiqueta} htmlFor="maximo">Cupo (opcional)</label>
          <input className={ui.entrada} id="maximo" name="maximo" type="number" inputMode="numeric" min={MINIMO_EVENTO}
            placeholder="Sin límite" defaultValue={datos?.maximo} aria-invalid={!!errores.maximo} />
        </div>
      </div>
      <Fallo texto={errores.minimo ?? errores.maximo} />

      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor="descripcion">Contá qué van a hacer (opcional)</label>
        <textarea className={ui.entrada} id="descripcion" name="descripcion" rows={3} maxLength={DESCRIPCION_EVENTO_MAX}
          placeholder="Qué llevar, a quién le sirve, cómo va a ser." value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)} style={{ resize: 'vertical' }} />
        <AvisoContacto texto={descripcion} conError={!!errores.descripcion} />
        <Fallo texto={errores.descripcion} />
      </div>

      {general && <p className={ui.error} role="alert">{general}</p>}
      <button className={`${ui.boton} ${ui.primario} ${ui.bloque}`} type="submit" disabled={creando}>
        {creando ? 'Armando…' : 'Armar el encuentro'}
      </button>
      <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${slug}`}>Volver</Link>
    </form>
  );
}
