'use client';
/**
 * FORMULARIO "¿QUÉ DÍA LES QUEDA?" (s63-2): qué quieren hacer y 2 o 3 horarios para votar (el tercero es opcional).
 * Quien propone queda votando los suyos. Al guardar vuelve a la comunidad, donde sale la tarjeta para votar.
 */
import Link from 'next/link';
import { useActionState, useId } from 'react';
import { Fallo, useCampos } from './campos';
import { proponerDiasAccion, type EstadoProponerDias } from '@/app/(con-sesion)/comunidades/[slug]/que-dia/acciones';
import { OPCIONES_DE_DIA, TITULO_DE_VOTACION, VOTAR_NO_APUNTA } from '@/dominio/que-dia';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoProponerDias = { errores: {} };

function Horario({ numero, fallo }: { numero: number; fallo?: string }) {
  const base = useId();
  const opcional = numero > OPCIONES_DE_DIA.minimo;
  return (
    <fieldset className={`${ui.campo} ${ui.grupo}`}>
      <legend className={ui.etiqueta}>Horario {numero}{opcional ? ' (opcional)' : ''}</legend>
      <div className={ui.dos}>
        <input className={ui.entrada} id={`${base}-fecha`} name={`fecha${numero}`} type="date" aria-label={`Día del horario ${numero}`} aria-describedby={fallo} />
        <input className={ui.entrada} id={`${base}-hora`} name={`hora${numero}`} type="time" aria-label={`Hora del horario ${numero}`} aria-describedby={fallo} />
      </div>
    </fieldset>
  );
}

export function FormularioQueDia({ slug, comunidad }: { slug: string; comunidad: string }) {
  const [{ errores, general, titulo }, accion, guardando] = useActionState(proponerDiasAccion, INICIAL);
  const { idDe, idDelFallo, campo } = useCampos(errores);
  const falloDeHorarios = errores.horarios ? idDelFallo('horarios') : undefined;

  return (
    <form action={accion} className={ui.tarjeta} noValidate>
      <input type="hidden" name="slug" value={slug} />
      <p className={ui.titulo}>¿Qué día les queda?</p>
      <p className={ui.nota}>Poné 2 o 3 horarios y que {comunidad} vote. Cuando cierre, armás las ganas con el que ganó.</p>
      <div className={ui.campo}>
        <label className={ui.etiqueta} htmlFor={idDe('titulo')}>¿Qué quieren hacer?</label>
        <input className={ui.entrada} {...campo('titulo')} defaultValue={titulo} maxLength={TITULO_DE_VOTACION.maximo} placeholder="Ajedrez en el parque" />
        <Fallo id={idDelFallo('titulo')} texto={errores.titulo} />
      </div>
      {Array.from({ length: OPCIONES_DE_DIA.maximo }, (_, i) => <Horario key={i} numero={i + 1} fallo={falloDeHorarios} />)}
      <Fallo id={falloDeHorarios} texto={errores.horarios} />
      <p className={ui.nota}>El primero, en 3 días o más. Se decide a los 3 días o 2 días antes del primero, lo que pase antes. {VOTAR_NO_APUNTA}</p>
      <Fallo texto={general} alerta />
      <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} disabled={guardando}>{guardando ? 'Guardando…' : 'Preguntar'}</button>
      <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`/comunidades/${slug}/eventos/nuevo`}>Ya sé el día</Link>
    </form>
  );
}
