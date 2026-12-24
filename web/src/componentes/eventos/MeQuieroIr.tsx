'use client';
/**
 * ME QUIERO IR (s30-2): en un encuentro en persona, para quien está apuntada y mientras pasa, un enlace chico y
 * neutro abre una hoja con 3 opciones: "Me voy, todo bien" (guarda la salida, privada), avisar al contacto de
 * confianza (WhatsApp que la persona manda ella misma) o llamar al 110. Sin chat ni mensajes privados.
 * Reglas y textos en dominio/me-quiero-ir.ts.
 */
import { useActionState, useState } from 'react';
import { meQuieroIrAccion, type EstadoMeQuieroIr } from '@/app/(con-sesion)/eventos/acciones';
import { ENLACE_EMERGENCIA, FRASE_PARA_IRSE, TEXTO_ENLACE_SALIR, TEXTO_YA_TE_FUISTE, TEXTOS_PARA_IRSE, VERDAD_EMERGENCIA } from '@/dominio/me-quiero-ir';
import { AvisarConfianza } from './AvisarConfianza';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoMeQuieroIr = {};

type Props = { eventoId: string; yaMeFui: boolean; enlaceContacto: string | null; compartiendo: boolean };

export function MeQuieroIr({ eventoId, yaMeFui, enlaceContacto, compartiendo }: Props) {
  const [abierta, setAbierta] = useState(false);
  const [{ error }, accion, enviando] = useActionState(meQuieroIrAccion, INICIAL);

  if (yaMeFui) return <p className={`${ui.nota} ${estilos.hojaDiscretaListo}`}>{TEXTO_YA_TE_FUISTE}</p>;

  return (
    <div className={estilos.conHojaDiscreta}>
      <button type="button" className={estilos.enlaceDiscreto} aria-expanded={abierta} aria-controls="hoja-me-quiero-ir"
        onClick={() => setAbierta((a) => !a)}>
        {TEXTO_ENLACE_SALIR}
      </button>
      {abierta && (
        <section id="hoja-me-quiero-ir" className={estilos.hojaDiscreta} aria-label={TEXTO_ENLACE_SALIR}>
          <p><b>{FRASE_PARA_IRSE}</b></p>
          <form action={accion}>
            <input type="hidden" name="eventoId" value={eventoId} />
            <button type="submit" disabled={enviando} className={`${ui.boton} ${ui.suave} ${ui.bloque}`}>{TEXTOS_PARA_IRSE.todo_bien}</button>
          </form>
          {enlaceContacto && (
            <AvisarConfianza eventoId={eventoId} enlace={enlaceContacto} compartiendo={compartiendo} etiqueta={TEXTOS_PARA_IRSE.contacto} />
          )}
          <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={ENLACE_EMERGENCIA}>{TEXTOS_PARA_IRSE.emergencia}</a>
          <p className={ui.nota}>{VERDAD_EMERGENCIA}</p>
          {error && <p className={ui.error} role="alert">{error}</p>}
        </section>
      )}
    </div>
  );
}
