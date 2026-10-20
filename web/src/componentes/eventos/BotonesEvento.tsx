'use client';
/**
 * BOTONES DE EVENTO: "Voy" (muestra el motivo si la base no deja: cerró, sin cupo…),
 * "Ya no voy" y compartir por WhatsApp. WhatsApp es el altavoz; el evento vive en DORA.
 */
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { voyAccion, yaNoVoyAccion, type EstadoVoy } from '@/app/(con-sesion)/eventos/acciones';
import ui from '@/componentes/ui/ui.module.css';

const INICIAL: EstadoVoy = {};

export function BotonVoy({ eventoId }: { eventoId: string }) {
  const [{ error }, accion, enviando] = useActionState(voyAccion, INICIAL);
  return (
    <form action={accion}>
      <input type="hidden" name="eventoId" value={eventoId} />
      <button type="submit" className={`${ui.boton} ${ui.primario} ${ui.bloque}`} disabled={enviando}>
        {enviando ? 'Apuntándote…' : 'Voy'}
      </button>
      {error && <p className={ui.error} role="alert" style={{ marginTop: 8 }}>{error}</p>}
    </form>
  );
}

function BotonEnvio({ texto, cargando }: { texto: string; cargando: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${ui.boton} ${ui.suave} ${ui.bloque}`} disabled={pending}>
      {pending ? cargando : texto}
    </button>
  );
}

export function BotonYaNoVoy({ eventoId }: { eventoId: string }) {
  return (
    <form action={yaNoVoyAccion}>
      <input type="hidden" name="eventoId" value={eventoId} />
      <BotonEnvio texto="Ya no voy" cargando="Liberando tu lugar…" />
    </form>
  );
}

export function BotonCompartir({ texto }: { texto: string }) {
  return (
    <a className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
      target="_blank" rel="noopener noreferrer">
      Compartir por WhatsApp
    </a>
  );
}
