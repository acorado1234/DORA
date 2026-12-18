'use client';
/**
 * YO LO LLEVO (pantalla): quien organiza dice qué hace falta ("balón") y una persona que va lo toma.
 * Solo lo ven quienes se suman; nunca la vista pública ni la tarjeta de WhatsApp. Es opcional: ir no cuesta nada.
 */
import { useActionState } from 'react';
import { guardarHaceFaltaAccion, yoLoLlevoAccion, type EstadoHaceFalta } from '@/app/(con-sesion)/eventos/acciones';
import { HACE_FALTA_MAX } from '@/dominio/hace-falta';
import { primerNombre } from '@/dominio/perfiles';
import type { HaceFalta } from '@/datos/hace-falta';
import { Fallo, useCampos } from '@/componentes/formularios/campos';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoHaceFalta = {};

/** Quien organiza pone, cambia o borra lo que hace falta. Si lo cambia, nadie lo lleva todavía. */
export function EditarHaceFalta({ eventoId, actual }: { eventoId: string; actual: string | null }) {
  const [{ error, guardado }, accion, guardando] = useActionState(guardarHaceFaltaAccion, INICIAL);
  const { idDe, idDelFallo, campo } = useCampos({ haceFalta: error });
  return (
    <form action={accion} className={estilos.punto}>
      <input type="hidden" name="eventoId" value={eventoId} />
      <label className={ui.etiqueta} htmlFor={idDe('haceFalta')}>¿Hace falta algo?</label>
      <div className={estilos.puntoFila}>
        <input className={ui.entrada} {...campo('haceFalta')} maxLength={HACE_FALTA_MAX}
          placeholder="Ej. balón" defaultValue={actual ?? ''} />
        <button type="submit" className={`${ui.boton} ${ui.suave}`} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
      <p className={ui.nota}>{guardado && !error ? 'Listo, ya lo ven quienes se sumaron.' : 'Opcional. Solo lo ven quienes se suman.'}</p>
      <Fallo id={idDelFallo('haceFalta')} texto={error} alerta />
    </form>
  );
}

/** Quien va ve qué hace falta y quién lo lleva; si nadie, "Yo lo llevo"; si es uno mismo, "Ya no lo llevo". */
export function YoLoLlevo({ eventoId, haceFalta, miId }: { eventoId: string; haceFalta: HaceFalta; miId: string }) {
  const [{ error }, accion, enviando] = useActionState(yoLoLlevoAccion, INICIAL);
  const loLlevoYo = haceFalta.llevaId === miId;
  const libre = haceFalta.llevaId === null;
  return (
    <form action={accion} className={estilos.punto} data-prueba="hace-falta">
      <input type="hidden" name="eventoId" value={eventoId} />
      {loLlevoYo && <input type="hidden" name="soltar" value="si" />}
      <p><b>Hace falta: {haceFalta.cosa}</b></p>
      {libre ? (
        <>
          <p className={ui.nota}>Si lo tenés, avisá que lo llevás. Si no, igual vení.</p>
          <button type="submit" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} disabled={enviando}>{enviando ? 'Un momento…' : 'Yo lo llevo'}</button>
        </>
      ) : loLlevoYo ? (
        <>
          <p className={ui.nota}>Lo llevás vos. ¡Gracias!</p>
          <button type="submit" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} disabled={enviando}>{enviando ? 'Un momento…' : 'Ya no lo llevo'}</button>
        </>
      ) : (
        <p className={ui.nota}>Lo lleva {primerNombre(haceFalta.llevaNombre ?? '')}.</p>
      )}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
