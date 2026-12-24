'use client';
/**
 * AVISAR A ALGUIEN DE CONFIANZA (s66-2): el botón que abre el WhatsApp que la persona manda ella misma (adónde va,
 * a qué hora termina y cómo cuida DORA) y le suma "Seguí cómo voy acá: <enlace>" de "Seguí mi encuentro".
 * El enlace se crea al tocar, no al abrir la página (crear otro revoca el anterior). Si hay uno vigente, debajo
 * va "Dejar de compartir". Lo mismo antes del encuentro, en "Ahora" y en "Me quiero ir".
 */
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { avisarConfianzaAccion, dejarDeCompartirAccion, type EstadoDejarDeCompartir } from '@/app/(con-sesion)/eventos/acciones';
import { TEXTO_DEJAR_DE_COMPARTIR, TEXTO_DEJASTE_DE_COMPARTIR } from '@/dominio/seguimiento';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoDejarDeCompartir = {};

type Props = { eventoId: string; enlace: string; compartiendo: boolean; etiqueta: string };

export function AvisarConfianza({ eventoId, enlace, compartiendo, etiqueta }: Props) {
  const [{ listo, error }, dejar, dejando] = useActionState(dejarDeCompartirAccion, INICIAL);
  return (
    <>
      <form action={avisarConfianzaAccion}>
        <input type="hidden" name="eventoId" value={eventoId} />
        <input type="hidden" name="enlace" value={enlace} />
        <BotonAvisar etiqueta={etiqueta} />
      </form>
      {compartiendo && !listo && (
        <form action={dejar}>
          <input type="hidden" name="eventoId" value={eventoId} />
          <button type="submit" className={estilos.enlaceDiscreto} disabled={dejando}>{TEXTO_DEJAR_DE_COMPARTIR}</button>
        </form>
      )}
      {listo && <p className={ui.nota} role="status">{TEXTO_DEJASTE_DE_COMPARTIR}</p>}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </>
  );
}

function BotonAvisar({ etiqueta }: { etiqueta: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={`${ui.boton} ${ui.suave} ${ui.bloque}`}>{etiqueta}</button>;
}
