/**
 * PUNTO DE ENCUENTRO Y ENLACE EN LA PÁGINA DE UNAS GANAS, cuando la base no contestó.
 * A quien le toca verlos se le dice que no cargaron, para que no crea que no hay. A quien organiza no se le
 * ofrece el formulario del punto vacío: guardarlo así borraría el que ya había.
 */
import type { DatoLeido, Evento } from '@/datos/eventos';
import { leTocaElEnlace, leTocaElPunto, type QuienMira } from '@/dominio/punto-y-enlace';
import { NoCargo } from '@/componentes/ui/NoCargo';
import { EditarPuntoDeEncuentro } from './PuntoDeEncuentro';
import estilos from './eventos.module.css';

type Props = { evento: Evento; quien: QuienMira };

export function PuntoSinCargar({ evento, quien, punto }: Props & { punto: DatoLeido }) {
  if (punto.cargo || !leTocaElPunto(evento, quien)) return null;
  return <div className={estilos.punto}><NoCargo que="el punto de encuentro" href={`/eventos/${evento.id}`} /></div>;
}

export function EnlaceSinCargar({ evento, quien, enlace }: Props & { enlace: DatoLeido }) {
  if (enlace.cargo || !leTocaElEnlace(evento, quien)) return null;
  return <div className={estilos.punto}><NoCargo que="el enlace de la reunión" href={`/eventos/${evento.id}`} /></div>;
}

export function PuntoDeQuienOrganiza({ evento, quien, punto }: Props & { punto: DatoLeido }) {
  if (!punto.cargo || !quien.organizo || !leTocaElPunto(evento, quien)) return null;
  return <EditarPuntoDeEncuentro eventoId={evento.id} actual={punto.texto} />;
}
