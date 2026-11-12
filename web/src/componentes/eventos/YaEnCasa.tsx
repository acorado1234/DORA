'use client';
/**
 * ¿YA ESTÁS EN CASA?: después de un encuentro en persona donde marcaste "Ya llegué".
 * "Sí, ya estoy" cuenta como "Todo bien" y abre WhatsApp con el mensaje para que elijas a quién
 * mandarlo (DORA no guarda ni lee contactos ni chats). "Todavía no" cierra la tarjeta en este
 * teléfono y deja el "¿Todo bien?" de siempre.
 */
import { useActionState, useState, useSyncExternalStore } from 'react';
import { todoBienAccion, type EstadoTodoBien } from '@/app/(con-sesion)/eventos/acciones';
import { enlaceYaEnCasa } from '@/dominio/llegadas';
import { TodoBien } from './TodoBien';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

const INICIAL: EstadoTodoBien = {};
const clave = (eventoId: string) => `dora-ya-en-casa-todavia-${eventoId}`;

function dijoTodaviaNo(eventoId: string): boolean {
  try {
    return window.localStorage.getItem(clave(eventoId)) === '1';
  } catch {
    return false;
  }
}

function escucharAlmacenamiento(avisar: () => void) {
  window.addEventListener('storage', avisar);
  return () => window.removeEventListener('storage', avisar);
}

function recordarTodaviaNo(eventoId: string) {
  try {
    window.localStorage.setItem(clave(eventoId), '1');
  } catch {
    // sin almacenamiento: se cierra solo por ahora
  }
}

export function YaEnCasa({ eventoId, titulo }: { eventoId: string; titulo: string }) {
  const guardado = useSyncExternalStore(escucharAlmacenamiento, () => dijoTodaviaNo(eventoId), () => false);
  const [cerrada, setCerrada] = useState(false);
  const [{ error }, accion, enviando] = useActionState(todoBienAccion, INICIAL);

  if (guardado || cerrada) return <TodoBien eventoId={eventoId} titulo={titulo} respuesta={null} />;

  const todaviaNo = () => {
    recordarTodaviaNo(eventoId);
    setCerrada(true);
  };

  return (
    <form action={accion} className={estilos.repetimos} aria-label="¿Ya estás en casa?">
      <input type="hidden" name="eventoId" value={eventoId} />
      <input type="hidden" name="bien" value="si" />
      <p className={estilos.repetimosTitulo}>¿Ya estás en casa?</p>
      <p className={ui.nota}>Después de {titulo}. Si decís que sí, se abre WhatsApp para avisarle a quien vos querás.</p>
      <div className={ui.dos}>
        <button type="button" className={`${ui.boton} ${ui.suave}`} onClick={todaviaNo} disabled={enviando}>Todavía no</button>
        <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={enviando}
          onClick={() => window.open(enlaceYaEnCasa(titulo), '_blank', 'noopener')}>{enviando ? 'Guardando…' : 'Sí, ya estoy'}</button>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}
