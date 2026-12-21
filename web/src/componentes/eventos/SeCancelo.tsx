/**
 * "SE CANCELÓ" (s60-2): arriba de unas ganas canceladas, qué pasó y a dónde seguir. Nunca un callejón:
 *   quien organizaba → "Probemos otro día" (les avisa a las mismas personas) o armar otras;
 *   quien iba → unas parecidas de la comunidad o lo que se está armando, y "Armar las tuyas".
 */
import Link from 'next/link';
import { GANAS_NUEVAS } from '@/dominio/acceso';
import type { ParecidaAbierta } from './OtraMesa';
import ui from '@/componentes/ui/ui.module.css';
import estilos from './eventos.module.css';

type Props = {
  texto: string;
  /** El formulario ya lleno para otro día, solo para quien organizaba. */
  otroDia: string | null;
  parecida: ParecidaAbierta | null;
};

export function SeCancelo({ texto, otroDia, parecida }: Props) {
  const seguir = otroDia ? { href: otroDia, texto: 'Probemos otro día' }
    : parecida ? { href: `/eventos/${parecida.id}`, texto: 'Ver y sumarme' }
      : { href: '/inicio', texto: 'Ver lo que se está armando' };
  return (
    <section className={`${estilos.aviso} ${estilos.avisoConAcciones}`} aria-label="Se canceló">
      <p><b>{texto}</b></p>
      {otroDia && <p>Cuando lo publiqués, les avisamos a quienes iban.</p>}
      {!otroDia && parecida && <p>Hay unas parecidas: {parecida.titulo} · {parecida.cuando}</p>}
      <Link className={`${ui.boton} ${ui.primario} ${ui.bloque}`} href={seguir.href}>{seguir.texto}</Link>
      {!otroDia && <Link className={`${ui.boton} ${ui.suave} ${ui.bloque}`} href={GANAS_NUEVAS}>Armar las tuyas</Link>}
    </section>
  );
}
