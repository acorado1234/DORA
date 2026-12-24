/**
 * RECIÉN LLEGUÉ (/recien-llegue): 2 o 3 ganas reales cerca para quien llega solo a la U o a la capital, sin cuenta.
 * Cada tarjeta lleva a esas ganas, donde "Yo también" pide entrar y vuelve a sumarte.
 * `ganas` en null = no se pudieron leer. Sin ganas, invita a armar la primera: nunca ganas inventadas ni de ejemplo.
 */
import Link from 'next/link';
import type { GanasPublica } from '@/datos/publico';
import { GANAS_NUEVAS } from '@/dominio/acceso';
import ui from '@/componentes/ui/ui.module.css';
import { FilaPorArmarse } from './PorArmarse';

export function RecienLlegue({ ganas }: { ganas: GanasPublica[] | null }) {
  if (!ganas) {
    return (
      <section className={ui.tarjeta}>
        <h2 className={ui.titulo}>No pudimos cargar las ganas</h2>
        <p className={ui.nota}>Probá de nuevo en un momento.</p>
        <a href="/recien-llegue" className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Probar de nuevo</a>
      </section>
    );
  }
  if (ganas.length === 0) {
    return (
      <section className={ui.tarjeta}>
        <h2 className={ui.titulo}>Todavía no hay ganas cerca</h2>
        <p className={ui.nota}>Decí qué te gustaría hacer y otras personas que también llegaron se suman.</p>
        <Link href={GANAS_NUEVAS} className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Armá la primera</Link>
      </section>
    );
  }
  return (
    <>
      {ganas.map((g) => <FilaPorArmarse key={g.id} g={g} llamado="Yo también" />)}
      <Link href={GANAS_NUEVAS} className={`${ui.boton} ${ui.suave} ${ui.bloque}`}>Tengo ganas de otra cosa</Link>
    </>
  );
}
