/**
 * LO QUE SE ESTÁ ARMANDO (/se-arma): la lista que abre quien llega del enlace de la bio, sin cuenta.
 * Cada fila dice cuántos faltan, qué, qué día y en qué zona, y lleva a esas ganas. Nunca quiénes van ni el lugar exacto.
 * `ganas` en null = no se pudo leer. Si no hay ninguna, invita a armar las primeras, con `ideas` de DORA
 * (marcadas "Idea", sin persona ni "Faltan N") para quien no sabe por dónde empezar: nunca un callejón.
 */
import Link from 'next/link';
import type { GanasPublica } from '@/datos/publico';
import { GANAS_NUEVAS } from '@/dominio/acceso';
import { contadorGrande, diaCorto, dondeEnVistaPublica } from '@/dominio/eventos';
import type { IdeaConFecha } from '@/dominio/ideas';
import { luzDeInteres } from '@/componentes/ui/luz';
import ui from '@/componentes/ui/ui.module.css';
import { IdeasParaEstaSemana } from './IdeasParaEstaSemana';
import { claseDeBarra } from './PiezasEvento';
import estilos from './eventos.module.css';

/** Una fila de ganas abiertas. `llamado`: un texto de acción al pie (ej. "Yo también"); lleva a la misma página. */
export function FilaPorArmarse({ g, llamado }: { g: GanasPublica; llamado?: string }) {
  const contador = contadorGrande(g.minimo, g.van);
  return (
    <Link href={`/eventos/${g.id}`} className={`${estilos.tarjeta} ${ui.encendida}`} style={luzDeInteres(null)}>
      <span className={estilos.info}>
        <strong className={estilos.faltan}>{contador.grande}</strong>
        <span className={estilos.donde}>{contador.chico}</span>
        <span className={claseDeBarra(true)} aria-hidden="true">
          <i style={{ width: `${Math.max(Math.min(1, g.van / g.minimo) * 100, 4)}%` }} />
        </span>
        <span className={estilos.titulo}>{g.titulo}</span>
        <span className={estilos.donde}>{diaCorto(g.dia)} · {dondeEnVistaPublica(g)}</span>
        {llamado ? <span className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>{llamado}</span> : null}
      </span>
    </Link>
  );
}

export function PorArmarse({ ganas, ideas }: { ganas: GanasPublica[] | null; ideas: IdeaConFecha[] }) {
  if (!ganas) {
    return (
      <section className={ui.tarjeta}>
        <h2 className={ui.titulo}>No pudimos cargar las ganas</h2>
        <p className={ui.nota}>Probá de nuevo en un momento.</p>
        <a href="/se-arma" className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Probar de nuevo</a>
      </section>
    );
  }
  if (ganas.length === 0) {
    return (
      <>
        <section className={ui.tarjeta}>
          <h2 className={ui.titulo}>Todavía no hay ganas abiertas</h2>
          <p className={ui.nota}>Decí qué querés hacer y otras personas se suman.</p>
          <Link href={GANAS_NUEVAS} className={`${ui.boton} ${ui.primario} ${ui.bloque}`}>Armá las primeras</Link>
        </section>
        <IdeasParaEstaSemana ideas={ideas} />
      </>
    );
  }
  return (
    <>
      {ganas.map((g) => <FilaPorArmarse key={g.id} g={g} />)}
      <Link href={GANAS_NUEVAS} className={`${ui.boton} ${ui.suave} ${ui.bloque}`}>Tengo ganas de otra cosa</Link>
    </>
  );
}
