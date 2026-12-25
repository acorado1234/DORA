/**
 * GANAS DEL TALLER (/taller/CODIGO): "Te invitó el taller de …" con la tarjeta de esas ganas, sin cuenta.
 * La tarjeta lleva a las ganas, donde "Yo también" pide entrar y vuelve a sumarte.
 * Si las ganas ya no están entre las que se arman (se llenaron, por ejemplo), un botón lleva igual a ellas.
 */
import Link from 'next/link';
import type { GanasPublica } from '@/datos/publico';
import { textoTeInvito } from '@/dominio/talleres';
import ui from '@/componentes/ui/ui.module.css';
import { FilaPorArmarse } from './PorArmarse';

export function TeInvitoElTaller({ nombre, eventoId, ganas }: { nombre: string; eventoId: string; ganas: GanasPublica | null }) {
  return (
    <>
      <h1 className={ui.tituloGrande}>{textoTeInvito(nombre)}</h1>
      <p className={ui.nota}>Estas son las ganas del taller. Sumate y te avisamos cuando se arme.</p>
      {ganas
        ? <FilaPorArmarse g={ganas} llamado="Yo también" />
        : <Link href={`/eventos/${eventoId}`} className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Ver las ganas del taller</Link>}
    </>
  );
}
